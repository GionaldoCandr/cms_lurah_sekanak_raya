import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { prisma } from "@/lib/prisma";

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_PROPOSAL_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".jpg",
  ".jpeg",
  ".png",
] as const;
export const ALLOWED_PROPOSAL_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/jpg",
  "image/png",
]);

export const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png"] as const;
export const ALLOWED_IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);

const SAFE_STORED_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.(pdf|doc|docx|xls|xlsx|jpg|jpeg|png)$/i;

export function isRemoteBlobUrl(value: string): boolean {
  return value.startsWith("https://") || value.startsWith("http://");
}

export function isVercelBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export function getUploadDirectory(): string {
  const configuredDir = process.env.UPLOAD_DIR || "./storage/uploads";
  return path.resolve(process.cwd(), configuredDir);
}

export async function ensureUploadDirectory(): Promise<string> {
  const dir = getUploadDirectory();
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export interface StoredFileResult {
  fileName: string;
  filePath: string;
  fileMimeType: string;
  size: number;
}

function getExtension(filename: string): string {
  return path.extname(filename).toLowerCase();
}

function normalizeMimeType(ext: string, providedMime: string): string {
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".doc") return "application/msword";
  if (ext === ".docx") {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (ext === ".xls") return "application/vnd.ms-excel";
  if (ext === ".xlsx") {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".png") return "image/png";
  return providedMime || "application/octet-stream";
}

function hasValidMagicSignature(ext: string, buffer: Buffer): boolean {
  if (buffer.length < 4) return false;
  if (ext === ".pdf") {
    return buffer.subarray(0, 4).toString("ascii") === "%PDF";
  }
  if (ext === ".docx" || ext === ".xlsx") {
    // OOXML (DOCX/XLSX) is a ZIP container starting with PK\x03\x04
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  if (ext === ".doc" || ext === ".xls") {
    // Legacy Office OLE2 binary header D0 CF 11 E0
    return (
      buffer.length >= 8 &&
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0
    );
  }
  if (ext === ".jpg" || ext === ".jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === ".png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  return false;
}

export function validateUploadFile(
  file: File,
  mode: "proposal" | "image" = "proposal"
): { valid: true; ext: string; mimeType: string } | { valid: false; error: string } {
  if (!file || typeof file.name !== "string" || file.size <= 0) {
    return { valid: false, error: "Berkas tidak ditemukan atau berukuran 0 byte." };
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return { valid: false, error: "Ukuran berkas melebihi batas maksimal 5 MB." };
  }

  const ext = getExtension(file.name);
  const allowedExts = mode === "image" ? ALLOWED_IMAGE_EXTENSIONS : ALLOWED_PROPOSAL_EXTENSIONS;
  const allowedMimes = mode === "image" ? ALLOWED_IMAGE_MIME_TYPES : ALLOWED_PROPOSAL_MIME_TYPES;

  if (!allowedExts.includes(ext as never)) {
    return {
      valid: false,
      error:
        mode === "image"
          ? "Format foto lokasi harus berupa JPG atau PNG."
          : "Format file harus berupa PDF, Word (DOC/DOCX), Excel (XLS/XLSX), JPG, atau PNG.",
    };
  }

  if (file.type && !allowedMimes.has(file.type.toLowerCase())) {
    return {
      valid: false,
      error: `Tipe MIME berkas (${file.type}) tidak diizinkan.`,
    };
  }

  return {
    valid: true,
    ext,
    mimeType: normalizeMimeType(ext, file.type),
  };
}

export async function saveUploadedFile(
  file: File,
  prefix: "proposal" | "foto" | "pendukung" = "proposal",
  mode: "proposal" | "image" = "proposal"
): Promise<StoredFileResult> {
  const check = validateUploadFile(file, mode);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!hasValidMagicSignature(check.ext, buffer)) {
    throw new Error("Isi berkas tidak sesuai dengan format file yang dipilih.");
  }

  const uniqueName = `${prefix}_${Date.now()}_${crypto.randomUUID().slice(0, 8)}${check.ext}`;
  const safeDisplayName = path.basename(file.name).replace(/[^\w.\-\s()]/g, "_").slice(0, 140);

  // 1. Gunakan Vercel Blob jika BLOB_READ_WRITE_TOKEN tersedia (Production Serverless)
  if (isVercelBlobConfigured()) {
    const blob = await put(`musrenbang/${uniqueName}`, buffer, {
      access: "public",
      contentType: check.mimeType,
      addRandomSuffix: false,
    });

    return {
      fileName: safeDisplayName || uniqueName,
      filePath: blob.url,
      fileMimeType: check.mimeType,
      size: buffer.length,
    };
  }

  const saveToDatabaseFallback = async () => {
    await prisma.uploadedFile.create({
      data: {
        storedName: uniqueName,
        mimeType: check.mimeType,
        size: buffer.length,
        data: new Uint8Array(buffer),
      },
    });
  };

  // 2. Lingkungan serverless Vercel tanpa BLOB_READ_WRITE_TOKEN memiliki filesystem read-only (/var/task).
  // Simpan langsung ke tabel UploadedFile di PostgreSQL agar proses unggah tetap berhasil.
  const isServerlessRuntime = Boolean(
    process.env.VERCEL ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.VERCEL_ENV
  );

  if (isServerlessRuntime) {
    await saveToDatabaseFallback();
    return {
      fileName: safeDisplayName || uniqueName,
      filePath: uniqueName,
      fileMimeType: check.mimeType,
      size: buffer.length,
    };
  }

  // 3. Fallback penyimpanan disk lokal untuk development / single-VPS Ubuntu
  try {
    const uploadDir = await ensureUploadDirectory();
    const targetPath = path.resolve(uploadDir, uniqueName);

    if (!targetPath.startsWith(uploadDir + path.sep)) {
      throw new Error("Path penyimpanan tidak valid.");
    }

    await fs.writeFile(targetPath, buffer);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "EROFS" || code === "EACCES" || code === "ENOENT" || code === "EPERM") {
      await saveToDatabaseFallback();
    } else {
      throw err;
    }
  }

  return {
    fileName: safeDisplayName || uniqueName,
    filePath: uniqueName,
    fileMimeType: check.mimeType,
    size: buffer.length,
  };
}

export function resolveSafeUploadPath(storedFilename: string): string | null {
  if (!SAFE_STORED_FILENAME_REGEX.test(storedFilename)) {
    return null;
  }
  const uploadDir = getUploadDirectory();
  const resolved = path.resolve(uploadDir, storedFilename);
  if (!resolved.startsWith(uploadDir + path.sep)) {
    return null;
  }
  return resolved;
}

export async function deleteStoredFile(storedPathOrUrl: string | null | undefined): Promise<void> {
  if (!storedPathOrUrl) return;

  if (isRemoteBlobUrl(storedPathOrUrl)) {
    if (!isVercelBlobConfigured()) return;
    try {
      await del(storedPathOrUrl);
    } catch {
      // Ignore cleanup error for remote blob
    }
    return;
  }

  const safePath = resolveSafeUploadPath(storedPathOrUrl);
  if (safePath) {
    try {
      await fs.unlink(safePath);
    } catch {
      // Ignore missing file on cleanup
    }
  }

  try {
    await prisma.uploadedFile.deleteMany({
      where: { storedName: storedPathOrUrl },
    });
  } catch {
    // Ignore missing DB file on cleanup
  }
}

export function createSeedFallbackPdf(title: string, nomorRegister: string): Buffer {
  const safeText = (str: string) => str.replace(/[()\\]/g, "");
  const streamContent = [
    "BT",
    "/F1 14 Tf",
    "50 760 Td",
    "(PEMERINTAH KOTA BATAM - KELURAHAN SEKANAK RAYA) Tj",
    "0 -24 Td",
    "/F1 11 Tf",
    `(DOKUMEN USULAN E-MUSRENBANG : ${safeText(nomorRegister)}) Tj`,
    "0 -20 Td",
    `(JUDUL : ${safeText(title)}) Tj`,
    "0 -28 Td",
    "(Dokumen lampiran contoh E-Musrenbang Kelurahan Sekanak Raya.) Tj",
    "ET",
  ].join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefPos = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}

export function createSeedFallbackPng(): Buffer {
  return Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
}
