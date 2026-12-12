import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { PROPOSAL_STATUS_META } from "@/lib/constants";
import { formatTanggalIndonesia } from "@/lib/format";
import { listProposalsForAdmin } from "@/services/proposal.service";

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  const safeFormulaPrefix = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  if (/[",\n\r]/.test(safeFormulaPrefix)) {
    return `"${safeFormulaPrefix.replace(/"/g, '""')}"`;
  }
  return safeFormulaPrefix;
}

export async function GET(request: Request) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") === "xlsx" ? "xlsx" : "csv";
    const status = searchParams.get("status") ?? undefined;
    const wilayah = searchParams.get("wilayah") ?? undefined;
    const search = searchParams.get("search") ?? undefined;

    const proposals = await listProposalsForAdmin({
      search,
      status,
      wilayahUsername: wilayah,
    });

    if (format === "xlsx") {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "E-Musrenbang Kelurahan Sekanak Raya";
      workbook.created = new Date();

      const sheet = workbook.addWorksheet("Usulan Musrenbang");

      sheet.mergeCells("A1:J1");
      sheet.getCell("A1").value =
        "DAFTAR USULAN MUSRENBANG KELURAHAN SEKANAK RAYA";
      sheet.getCell("A1").font = {
        bold: true,
        size: 14,
        color: { argb: "FF0F2942" },
      };
      sheet.getCell("A1").alignment = {
        horizontal: "center",
        vertical: "middle",
      };

      sheet.mergeCells("A2:J2");
      sheet.getCell("A2").value =
        "KECAMATAN BELAKANG PADANG — PEMERINTAH KOTA BATAM";
      sheet.getCell("A2").font = {
        bold: true,
        size: 11,
        color: { argb: "FF163B5E" },
      };
      sheet.getCell("A2").alignment = {
        horizontal: "center",
        vertical: "middle",
      };

      sheet.addRow([]);

      const headerRow = sheet.addRow([
        "No",
        "No. Register",
        "Tanggal Kirim",
        "Pengusul (RT/RW)",
        "Nama Ketua",
        "Permasalahan / Judul Usulan",
        "Kategori",
        "Alamat / Lokasi & Dimensi",
        "Foto Dokumentasi Lokasi",
        "Status & Catatan Admin",
      ]);

      headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FF0F2942" },
        };
        cell.alignment = {
          horizontal: "center",
          vertical: "middle",
          wrapText: true,
        };
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
      });

      proposals.forEach((p, idx) => {
        const statusLabel = PROPOSAL_STATUS_META[p.status].label;
        const statusText = p.catatanAdmin
          ? `${statusLabel} (${p.catatanAdmin})`
          : statusLabel;
        const fotoText = p.fotoName || p.fileName;

        const row = sheet.addRow([
          idx + 1,
          p.nomorRegister,
          formatTanggalIndonesia(p.createdAt),
          `${p.user.username} (${p.user.wilayah})`,
          p.user.namaKetua,
          p.judul,
          p.kategori,
          p.lokasi,
          fotoText,
          statusText,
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
      });

      sheet.columns = [
        { width: 6 },
        { width: 17 },
        { width: 15 },
        { width: 24 },
        { width: 22 },
        { width: 38 },
        { width: 26 },
        { width: 32 },
        { width: 28 },
        { width: 32 },
      ];

      const buffer = await workbook.xlsx.writeBuffer();
      return new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition":
            'attachment; filename="Rekap_Usulan_Musrenbang_Sekanak_Raya.xlsx"',
          "Cache-Control": "no-store",
        },
      });
    }

    const headers = [
      "No",
      "No Register",
      "Tanggal",
      "Username RT/RW",
      "Wilayah",
      "Nama Ketua",
      "Permasalahan / Judul Usulan",
      "Kategori",
      "Alamat / Lokasi & Dimensi",
      "Foto Dokumentasi Lokasi",
      "Status",
      "Catatan Admin",
    ];

    const rows = proposals.map((p, idx) =>
      [
        idx + 1,
        p.nomorRegister,
        formatTanggalIndonesia(p.createdAt),
        p.user.username,
        p.user.wilayah,
        p.user.namaKetua,
        p.judul,
        p.kategori,
        p.lokasi,
        p.fotoName || p.fileName,
        PROPOSAL_STATUS_META[p.status].label,
        p.catatanAdmin || "-",
      ]
        .map(escapeCsvCell)
        .join(",")
    );

    const csvBody =
      "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

    return new Response(csvBody, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="Rekap_Usulan_Musrenbang_Sekanak_Raya.csv"',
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
