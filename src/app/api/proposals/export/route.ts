import ExcelJS from "exceljs";
import JSZip from "jszip";
import { NextResponse } from "next/server";
import { getRequestClientInfo, requireSession } from "@/lib/auth";
import { PROPOSAL_STATUS_META } from "@/lib/constants";
import { formatTanggalIndonesia, getOptimizedPhotoUrl } from "@/lib/format";
import { writeAuditLog } from "@/services/audit.service";
import { listProposalsForExport } from "@/services/proposal.service";

const MAX_XLSX_ROWS = 150;
const MAX_CSV_ROWS = 2000;
const MAX_SERVER_ZIP_ROWS = 20;
const THUMBNAIL_BATCH_SIZE = 10;

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  const safeFormulaPrefix = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  if (/[",\n\r]/.test(safeFormulaPrefix)) {
    return `"${safeFormulaPrefix.replace(/"/g, '""')}"`;
  }
  return safeFormulaPrefix;
}

function getSafeZipPhotoExt(
  secureUrl: string,
  fileName: string,
  mimeType: string
): string {
  const urlLower = secureUrl.toLowerCase();
  if (urlLower.endsWith(".png")) return ".png";
  if (urlLower.endsWith(".webp")) return ".webp";
  if (urlLower.endsWith(".jpg") || urlLower.endsWith(".jpeg")) return ".jpg";
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  if (mimeType === "image/jpeg") return ".jpg";
  const nameLower = fileName.toLowerCase();
  if (nameLower.endsWith(".png")) return ".png";
  if (nameLower.endsWith(".webp")) return ".webp";
  return ".jpg";
}

function sanitizeFilenamePart(text: string, maxLen = 40): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, maxLen) || "foto"
  );
}

async function fetchRemoteImageBuffer(
  url: string,
  timeoutMs = 8000
): Promise<Buffer | null> {
  if (!url.startsWith("https://") && !url.startsWith("http://")) {
    return null;
  }
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0) return null;
    return Buffer.from(arrayBuf);
  } catch {
    return null;
  }
}

function buildExcelThumbnailUrl(secureUrl: string): string {
  if (!secureUrl.includes("res.cloudinary.com/") || !secureUrl.includes("/upload/")) {
    return secureUrl;
  }
  return secureUrl.replace(
    "/upload/",
    "/upload/c_fill,w_280,h_180,f_jpg,q_80/"
  );
}

async function mapInBatches<T, R>(
  items: T[],
  batchSize: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  for (let start = 0; start < items.length; start += batchSize) {
    const slice = items.slice(start, start + batchSize);
    const batchOut = await Promise.all(
      slice.map((item, offset) => worker(item, start + offset))
    );
    for (let i = 0; i < batchOut.length; i++) {
      results[start + i] = batchOut[i];
    }
  }
  return results;
}

async function buildMusrenbangWorkbookBuffer(
  proposals: Awaited<ReturnType<typeof listProposalsForExport>>,
  includeZipHint: boolean
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "E-Musrenbang Kelurahan Sekanak Raya";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Daftar Usulan Musrenbang");

  sheet.mergeCells("A1:L1");
  sheet.getCell("A1").value = "DAFTAR USULAN MUSRENBANG KELURAHAN SEKANAK RAYA";
  sheet.getCell("A1").font = { bold: true, size: 14, color: { argb: "FF0F2942" } };
  sheet.getCell("A1").alignment = { horizontal: "center", vertical: "middle" };

  sheet.mergeCells("A2:L2");
  sheet.getCell("A2").value = "KECAMATAN BELAKANG PADANG — PEMERINTAH KOTA BATAM";
  sheet.getCell("A2").font = { bold: true, size: 11, color: { argb: "FF163B5E" } };
  sheet.getCell("A2").alignment = { horizontal: "center", vertical: "middle" };

  sheet.addRow([]);

  const headerRow = sheet.addRow([
    "No",
    "No. Register",
    "Tanggal Kirim",
    "Pengusul (RT/RW)",
    "Nama Ketua",
    "Permasalahan / Usulan",
    "Kategori",
    "Alamat",
    "Volume / Satuan",
    "Dimensi",
    "Status & Catatan Admin",
    "Foto Lokasi Usulan",
  ]);
  headerRow.height = 28;

  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F2942" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };
  });

  // Fetch thumbnail JPEG ringan secara bertahap (maks 10 paralel) agar aman dari rate limit
  const thumbnailBuffers = await mapInBatches(
    proposals,
    THUMBNAIL_BATCH_SIZE,
    async (p) => {
      const primaryPhoto = p.photos.find((ph) => ph.isPrimary) ?? p.photos[0];
      if (!primaryPhoto?.secureUrl) return null;
      return fetchRemoteImageBuffer(buildExcelThumbnailUrl(primaryPhoto.secureUrl));
    }
  );

  proposals.forEach((p, idx) => {
    const statusLabel = PROPOSAL_STATUS_META[p.status].label;
    const baseStatusText = p.catatanAdmin
      ? `${statusLabel} (${p.catatanAdmin})`
      : statusLabel;
    const extraPhotoNote =
      includeZipHint && p.photos.length > 1
        ? `\n[+${p.photos.length - 1} foto tambahan di folder Lampiran_Foto_Usulan/${p.nomorRegister}/]`
        : "";
    const statusText = `${baseStatusText}${extraPhotoNote}`;

    const primaryPhoto = p.photos.find((ph) => ph.isPrimary) ?? p.photos[0];
    const photoUrl = primaryPhoto?.secureUrl || "";
    const thumbBuf = thumbnailBuffers[idx];

    const row = sheet.addRow([
      idx + 1,
      p.nomorRegister,
      formatTanggalIndonesia(p.createdAt),
      `${p.user.username} (${p.user.wilayah})`,
      p.user.namaKetua,
      p.judul,
      p.kategori,
      p.alamatLokasi,
      p.volumeSatuan,
      p.dimensi,
      statusText,
      thumbBuf ? "" : photoUrl ? "Lihat Foto Lokasi" : "-",
    ]);

    row.eachCell((cell) => {
      cell.alignment = { vertical: "top", wrapText: true };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });

    if (thumbBuf) {
      row.height = 92;
      const imageId = workbook.addImage({
        buffer: thumbBuf,
        extension: "jpeg",
      });
      const zeroBasedRow = row.number - 1;
      sheet.addImage(imageId, {
        tl: { col: 11.08, row: zeroBasedRow + 0.08 },
        br: { col: 11.92, row: zeroBasedRow + 0.92 },
      });
    } else if (photoUrl.startsWith("https://") || photoUrl.startsWith("http://")) {
      const photoCell = row.getCell(12);
      photoCell.value = {
        text: "Lihat Foto Lokasi",
        hyperlink: photoUrl,
      };
      photoCell.font = { color: { argb: "FF0F766E" }, underline: true };
    }
  });

  sheet.columns = [
    { width: 6 },
    { width: 17 },
    { width: 15 },
    { width: 24 },
    { width: 22 },
    { width: 34 },
    { width: 24 },
    { width: 28 },
    { width: 18 },
    { width: 22 },
    { width: 32 },
    { width: 26 },
  ];

  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer as unknown as ArrayBuffer);
}

export async function GET(request: Request) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const rawFormat = searchParams.get("format");
    const format =
      rawFormat === "manifest"
        ? "manifest"
        : rawFormat === "zip"
        ? "zip"
        : rawFormat === "xlsx"
        ? "xlsx"
        : "csv";

    const wilayah = searchParams.get("wilayah") ?? undefined;
    const search = searchParams.get("search") ?? undefined;
    const tahun =
      searchParams.get("tahun") ?? String(new Date().getFullYear());
    const dateFrom = searchParams.get("dateFrom") ?? undefined;
    const dateTo = searchParams.get("dateTo") ?? undefined;
    const includeZipHint = searchParams.get("includeZipHint") === "1";

    // Hanya mengekspor usulan yang sudah sah DITERIMA / Teregister pada periode terpilih
    const proposals = await listProposalsForExport({
      search,
      wilayahUsername: wilayah,
      tahun,
      dateFrom,
      dateTo,
    });

    if (format === "xlsx" && proposals.length > MAX_XLSX_ROWS) {
      return NextResponse.json(
        {
          error: `Jumlah usulan (${proposals.length}) melebihi batas maksimal ${MAX_XLSX_ROWS} baris untuk satu file Excel ber-thumbnail. Silakan persempit filter per RW atau rentang tanggal.`,
        },
        { status: 400 }
      );
    }

    if (format === "csv" && proposals.length > MAX_CSV_ROWS) {
      return NextResponse.json(
        {
          error: `Jumlah usulan (${proposals.length}) melebihi batas maksimal ${MAX_CSV_ROWS} baris untuk export CSV. Silakan persempit filter tahun atau tanggal.`,
        },
        { status: 400 }
      );
    }

    if (format === "zip" && proposals.length > MAX_SERVER_ZIP_ROWS) {
      return NextResponse.json(
        {
          error: `Untuk menghindari batas payload server, export ZIP langsung di server dibatasi maksimal ${MAX_SERVER_ZIP_ROWS} usulan. Gunakan tombol Export Paket Lengkap (.zip) di Dashboard Admin atau persempit filter.`,
        },
        { status: 400 }
      );
    }

    // Catat AuditLog (kecuali saat client-zip hanya mengambil xlsx pendamping untuk manifest yang sama)
    if (!(format === "xlsx" && includeZipHint)) {
      const clientInfo = await getRequestClientInfo();
      await writeAuditLog({
        actorId: session.userId,
        actorName: session.username,
        actorRole: session.role,
        action: "PROPOSAL_EXPORTED",
        entityType: "Export",
        summary: `Admin ${session.username} mengekspor ${proposals.length} usulan DITERIMA (Tahun: ${tahun}) ke format ${
          format === "manifest" ? "ZIP_CLIENT" : format.toUpperCase()
        }.`,
        metadata: {
          format: format === "manifest" ? "zip" : format,
          rowCount: proposals.length,
          status: "DITERIMA",
          tahun,
          wilayah: wilayah || "ALL",
          dateFrom: dateFrom || null,
          dateTo: dateTo || null,
        },
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
      });
    }

    if (format === "manifest") {
      if (proposals.length > MAX_XLSX_ROWS) {
        return NextResponse.json(
          {
            error: `Jumlah usulan (${proposals.length}) melebihi batas maksimal ${MAX_XLSX_ROWS} baris per paket ZIP. Silakan filter per wilayah RW atau rentang tanggal.`,
          },
          { status: 400 }
        );
      }

      const items = proposals.map((p) => {
        const slug = sanitizeFilenamePart(p.judul, 36);
        return {
          nomorRegister: p.nomorRegister,
          judul: p.judul,
          photos: p.photos.map((photo, idx) => {
            const label = photo.isPrimary ? "UTAMA" : "TAMBAHAN";
            const seq = String(idx + 1).padStart(2, "0");
            const ext = getSafeZipPhotoExt(
              photo.secureUrl,
              photo.fileName,
              photo.mimeType
            );
            return {
              zipFileName: `${seq}_${label}_${slug}${ext}`,
              originalFileName: photo.fileName,
              downloadUrl: getOptimizedPhotoUrl(photo.secureUrl, 1600),
              rawUrl: photo.secureUrl,
            };
          }),
        };
      });

      const totalPhotos = items.reduce((acc, p) => acc + p.photos.length, 0);
      return NextResponse.json({
        tahun,
        totalProposals: items.length,
        totalPhotos,
        proposals: items,
      });
    }

    if (format === "zip") {
      const zip = new JSZip();
      const excelBytes = await buildMusrenbangWorkbookBuffer(proposals, true);
      zip.file("Daftar_Usulan_Musrenbang_Sekanak_Raya.xlsx", excelBytes);

      const photosRoot = zip.folder("Lampiran_Foto_Usulan");
      if (photosRoot) {
        await mapInBatches(proposals, 5, async (p) => {
          if (p.photos.length === 0) return;
          const regFolder = photosRoot.folder(p.nomorRegister);
          if (!regFolder) return;

          const slug = sanitizeFilenamePart(p.judul, 36);
          const missingNotes: string[] = [];

          await Promise.all(
            p.photos.map(async (photo, photoIdx) => {
              const label = photo.isPrimary ? "UTAMA" : "TAMBAHAN";
              const seq = String(photoIdx + 1).padStart(2, "0");
              const ext = getSafeZipPhotoExt(
                photo.secureUrl,
                photo.fileName,
                photo.mimeType
              );
              const zipFileName = `${seq}_${label}_${slug}${ext}`;

              const downloadUrl = getOptimizedPhotoUrl(photo.secureUrl, 1600);
              const fileBuf = await fetchRemoteImageBuffer(downloadUrl, 10000);
              if (fileBuf) {
                regFolder.file(zipFileName, fileBuf);
              } else {
                missingNotes.push(
                  `- ${zipFileName} (${photo.fileName}) tidak dapat diunduh dari URL: ${photo.secureUrl}`
                );
              }
            })
          );

          if (missingNotes.length > 0) {
            regFolder.file(
              "CATATAN_LAMPIRAN.txt",
              [
                `Catatan Lampiran Foto — ${p.nomorRegister}`,
                "Beberapa file foto berikut tidak tersedia saat export dibuat:",
                ...missingNotes,
              ].join("\n")
            );
          }
        });
      }

      const zipUint8 = await zip.generateAsync({
        type: "uint8array",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });

      const dateTag = new Date().toISOString().slice(0, 10);
      return new Response(new Uint8Array(zipUint8), {
        status: 200,
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": `attachment; filename="Paket_Usulan_Musrenbang_Sekanak_Raya_${tahun}_${dateTag}.zip"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (format === "xlsx") {
      const excelBytes = await buildMusrenbangWorkbookBuffer(
        proposals,
        includeZipHint
      );
      return new Response(new Uint8Array(excelBytes), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="Daftar_Usulan_Musrenbang_Sekanak_Raya_${tahun}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const headers = [
      "No",
      "No Register",
      "Tahun",
      "Tanggal Kirim",
      "Username RT/RW",
      "Wilayah",
      "Nama Ketua",
      "Permasalahan / Usulan",
      "Kategori",
      "Alamat",
      "Volume / Satuan",
      "Dimensi",
      "Status",
      "Catatan Admin",
      "Foto Lokasi Usulan",
    ];

    const rows = proposals.map((p, idx) => {
      const primaryPhoto = p.photos.find((ph) => ph.isPrimary) ?? p.photos[0];
      return [
        idx + 1,
        p.nomorRegister,
        p.tahunAnggaran,
        formatTanggalIndonesia(p.createdAt),
        p.user.username,
        p.user.wilayah,
        p.user.namaKetua,
        p.judul,
        p.kategori,
        p.alamatLokasi,
        p.volumeSatuan,
        p.dimensi,
        PROPOSAL_STATUS_META[p.status].label,
        p.catatanAdmin || "-",
        primaryPhoto?.secureUrl || "-",
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csvBody =
      "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

    return new Response(csvBody, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="Daftar_Usulan_Musrenbang_Sekanak_Raya_${tahun}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/proposals/export error:", error);
    return NextResponse.json(
      { error: "Gagal mengekspor rekap usulan Musrenbang." },
      { status: 500 }
    );
  }
}
