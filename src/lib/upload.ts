import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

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
    // Allow empty browser MIME types on some systems if extension matches, otherwise reject mismatch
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

  const uploadDir = await ensureUploadDirectory();
  const uniqueName = `${prefix}_${Date.now()}_${crypto.randomUUID().slice(0, 8)}${check.ext}`;
  const targetPath = path.resolve(uploadDir, uniqueName);

  if (!targetPath.startsWith(uploadDir + path.sep)) {
    throw new Error("Path penyimpanan tidak valid.");
  }

  await fs.writeFile(targetPath, buffer);

  // Sanitize display filename while preserving original readability
  const safeDisplayName = path.basename(file.name).replace(/[^\w.\-\s()]/g, "_").slice(0, 140);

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

export async function deleteStoredFile(storedFilename: string | null | undefined): Promise<void> {
  if (!storedFilename) return;
  const safePath = resolveSafeUploadPath(storedFilename);
  if (!safePath) return;
  try {
    await fs.unlink(safePath);
  } catch {
    // Ignore missing file on cleanup
  }
}
