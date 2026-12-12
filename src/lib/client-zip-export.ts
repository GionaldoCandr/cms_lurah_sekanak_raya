import JSZip from "jszip";

export interface ZipExportProgress {
  percent: number;
  label: string;
}

interface ManifestPhotoItem {
  zipFileName: string;
  originalFileName: string;
  downloadUrl: string;
  rawUrl: string;
}

interface ManifestProposalItem {
  nomorRegister: string;
  judul: string;
  photos: ManifestPhotoItem[];
}

interface ExportManifestResponse {
  tahun: string;
  totalProposals: number;
  totalPhotos: number;
  proposals: ManifestProposalItem[];
}

export async function downloadProposalZipClientSide(
  queryParams: URLSearchParams,
  onProgress?: (progress: ZipExportProgress) => void
): Promise<{ totalProposals: number; totalPhotos: number }> {
  onProgress?.({ percent: 5, label: "Mengambil daftar usulan & foto..." });

  const manifestParams = new URLSearchParams(queryParams);
  manifestParams.set("format", "manifest");

  const manifestRes = await fetch(
    `/api/proposals/export?${manifestParams.toString()}`
  );
  const manifestData = await manifestRes.json();

  if (!manifestRes.ok) {
    throw new Error(
      manifestData.error || "Gagal mengambil daftar usulan untuk export ZIP."
    );
  }

  const manifest = manifestData as ExportManifestResponse;
  if (manifest.totalProposals === 0) {
    throw new Error(
      "Tidak ada usulan berstatus Diterima yang sesuai dengan filter/tahun terpilih."
    );
  }

  onProgress?.({
    percent: 15,
    label: `Membuat file Excel (${manifest.totalProposals} usulan)...`,
  });

  const xlsxParams = new URLSearchParams(queryParams);
  xlsxParams.set("format", "xlsx");
  xlsxParams.set("includeZipHint", "1");

  const xlsxRes = await fetch(`/api/proposals/export?${xlsxParams.toString()}`);
  if (!xlsxRes.ok) {
    let errMsg = "Gagal menyiapkan file Excel pendamping.";
    try {
      const errJson = await xlsxRes.json();
      if (errJson?.error) errMsg = errJson.error;
    } catch {
      // Ignore parse error
    }
    throw new Error(errMsg);
  }

  const xlsxBuffer = await xlsxRes.arrayBuffer();
  const zip = new JSZip();
  zip.file("Daftar_Usulan_Musrenbang_Sekanak_Raya.xlsx", xlsxBuffer);

  const photosRoot = zip.folder("Lampiran_Foto_Usulan");

  // Flattened photo download tasks for clean concurrency control & progress tracking
  const tasks: Array<{
    nomorRegister: string;
    photo: ManifestPhotoItem;
  }> = [];

  for (const prop of manifest.proposals) {
    for (const photo of prop.photos) {
      tasks.push({ nomorRegister: prop.nomorRegister, photo });
    }
  }

  const missingByReg = new Map<string, string[]>();
  let completed = 0;
  const totalTasks = tasks.length;
  const CONCURRENCY = 4;

  for (let start = 0; start < tasks.length; start += CONCURRENCY) {
    const batch = tasks.slice(start, start + CONCURRENCY);
    await Promise.all(
      batch.map(async ({ nomorRegister, photo }) => {
        try {
          const targetUrl = photo.downloadUrl.startsWith("/")
            ? `${window.location.origin}${photo.downloadUrl}`
            : photo.downloadUrl;
          const res = await fetch(targetUrl, { cache: "no-store" });
          if (res.ok) {
            const bytes = await res.arrayBuffer();
            if (bytes.byteLength > 0 && photosRoot) {
              photosRoot.folder(nomorRegister)?.file(photo.zipFileName, bytes);
            } else {
              throw new Error("Empty image response");
            }
          } else {
            throw new Error(`HTTP ${res.status}`);
          }
        } catch {
          const list = missingByReg.get(nomorRegister) ?? [];
          list.push(
            `- ${photo.zipFileName} (${photo.originalFileName}) tidak dapat diunduh dari URL: ${photo.rawUrl}`
          );
          missingByReg.set(nomorRegister, list);
        } finally {
          completed += 1;
          const pct =
            totalTasks > 0
              ? 20 + Math.round((completed / totalTasks) * 68)
              : 88;
          onProgress?.({
            percent: pct,
            label: `Mengunduh foto ${completed} dari ${totalTasks}...`,
          });
        }
      })
    );
  }

  if (photosRoot) {
    for (const [nomorRegister, notes] of missingByReg.entries()) {
      photosRoot.folder(nomorRegister)?.file(
        "CATATAN_LAMPIRAN.txt",
        [
          `Catatan Lampiran Foto — ${nomorRegister}`,
          "Beberapa file foto berikut tidak tersedia saat export dibuat:",
          ...notes,
        ].join("\n")
      );
    }
  }

  onProgress?.({ percent: 92, label: "Mengompresi paket arsip ZIP..." });
  const zipBlob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  onProgress?.({ percent: 100, label: "Selesai!" });

  const dateTag = new Date().toISOString().slice(0, 10);
  const tahunLabel = manifest.tahun || String(new Date().getFullYear());
  const objectUrl = URL.createObjectURL(zipBlob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = `Paket_Usulan_Musrenbang_Sekanak_Raya_${tahunLabel}_${dateTag}.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

  return {
    totalProposals: manifest.totalProposals,
    totalPhotos: manifest.totalPhotos,
  };
}
