export interface UploadedCloudinaryPhoto {
  cloudinaryPublicId: string;
  secureUrl: string;
  fileName: string;
  mimeType: string;
  bytes: number;
  width?: number;
  height?: number;
}

const ALLOWED_IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp"] as const;
const MAX_ORIGINAL_BYTES = 8 * 1024 * 1024; // 8 MB before compression
const MAX_DIMENSION = 1600;

export function isAllowedPhotoFile(file: File): { valid: true } | { valid: false; error: string } {
  const lower = file.name.toLowerCase();
  const extOk = ALLOWED_IMAGE_EXT.some((ext) => lower.endsWith(ext));
  if (!extOk) {
    return {
      valid: false,
      error: "Format foto lokasi harus berupa JPG, JPEG, PNG, atau WebP.",
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: "File foto kosong (0 byte)." };
  }
  if (file.size > MAX_ORIGINAL_BYTES) {
    return {
      valid: false,
      error: "Ukuran file foto awal maksimal 8 MB.",
    };
  }
  return { valid: true };
}

/**
 * Resizes and compresses image client-side so rural/island users with limited bandwidth
 * can upload quickly without hitting serverless payload limits.
 */
async function compressImageForUpload(file: File): Promise<Blob> {
  if (typeof window === "undefined") return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;

      if (width <= MAX_DIMENSION && height <= MAX_DIMENSION && file.size <= 900 * 1024) {
        resolve(file);
        return;
      }

      if (width > height && width > MAX_DIMENSION) {
        height = Math.round((height * MAX_DIMENSION) / width);
        width = MAX_DIMENSION;
      } else if (height >= width && height > MAX_DIMENSION) {
        width = Math.round((width * MAX_DIMENSION) / height);
        height = MAX_DIMENSION;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob || file);
        },
        "image/jpeg",
        0.82
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

export async function uploadPhotoToCloudinary(
  file: File,
  options?: {
    judul?: string;
    roleLabel?: "utama" | "tambahan";
    onProgress?: (percent: number) => void;
  }
): Promise<UploadedCloudinaryPhoto> {
  const check = isAllowedPhotoFile(file);
  if (!check.valid) {
    throw new Error(check.error);
  }

  options?.onProgress?.(10);
  const sigRes = await fetch("/api/uploads/signature", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      judul: options?.judul,
      roleLabel: options?.roleLabel ?? "utama",
    }),
  });
  const sigData = await sigRes.json();
  if (!sigRes.ok) {
    throw new Error(
      sigData.error || "Gagal menyiapkan izin unggah foto ke Cloudinary."
    );
  }

  options?.onProgress?.(25);
  const compressed = await compressImageForUpload(file);

  const formData = new FormData();
  formData.append("file", compressed, file.name);
  formData.append("api_key", sigData.apiKey);
  formData.append("timestamp", String(sigData.timestamp));
  formData.append("signature", sigData.signature);
  formData.append("folder", sigData.folder);
  formData.append("public_id", sigData.publicId);
  formData.append("tags", sigData.tags);
  formData.append("allowed_formats", sigData.allowedFormats);

  const uploadUrl = `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`;

  const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", uploadUrl);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && options?.onProgress) {
        const pct = Math.min(
          95,
          25 + Math.round((event.loaded / event.total) * 70)
        );
        options.onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url) {
          resolve(parsed);
        } else {
          reject(
            new Error(
              parsed?.error?.message || "Gagal mengunggah foto ke Cloudinary."
            )
          );
        }
      } catch {
        reject(new Error("Respons server Cloudinary tidak valid."));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Gangguan jaringan saat mengunggah foto ke Cloudinary."));
    };

    xhr.send(formData);
  });

  options?.onProgress?.(100);

  return {
    cloudinaryPublicId: String(result.public_id),
    secureUrl: String(result.secure_url),
    fileName: file.name,
    mimeType:
      compressed instanceof File
        ? compressed.type || "image/jpeg"
        : compressed.type || "image/jpeg",
    bytes: typeof result.bytes === "number" ? result.bytes : compressed.size,
    width: typeof result.width === "number" ? result.width : undefined,
    height: typeof result.height === "number" ? result.height : undefined,
  };
}
