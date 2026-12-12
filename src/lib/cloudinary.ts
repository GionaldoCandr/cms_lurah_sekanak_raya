import crypto from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

export const CLOUDINARY_ROOT_FOLDER = "emusrenbang-sekanak-raya";

interface CloudinaryCreds {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function cleanEnvValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  return trimmed.replace(/^["']|["']$/g, "").trim() || undefined;
}

function parseCloudinaryCreds(): CloudinaryCreds | null {
  const cloudName = cleanEnvValue(process.env.CLOUDINARY_CLOUD_NAME);
  const apiKey = cleanEnvValue(process.env.CLOUDINARY_API_KEY);
  const apiSecret = cleanEnvValue(process.env.CLOUDINARY_API_SECRET);

  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }

  const url = cleanEnvValue(process.env.CLOUDINARY_URL);
  if (url && url.startsWith("cloudinary://")) {
    try {
      const parsed = new URL(url);
      if (parsed.username && parsed.password && parsed.hostname) {
        return {
          cloudName: decodeURIComponent(parsed.hostname),
          apiKey: decodeURIComponent(parsed.username),
          apiSecret: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function isCloudinaryConfigured(): boolean {
  return parseCloudinaryCreds() !== null;
}

export function getConfiguredCloudinary() {
  const creds = parseCloudinaryCreds();
  if (!creds) {
    throw new Error(
      "Konfigurasi Cloudinary belum lengkap. Isi CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, dan CLOUDINARY_API_SECRET (atau CLOUDINARY_URL) pada file .env."
    );
  }

  cloudinary.config({
    cloud_name: creds.cloudName,
    api_key: creds.apiKey,
    api_secret: creds.apiSecret,
    secure: true,
  });

  return { cloudinary, creds };
}

export function resolveRwAndRtFolderSegments(
  username: string,
  wilayah: string
): { rwSegment: string; leafSegment: string } {
  const rwFromWilayah = wilayah.match(/RW[\s._-]*(\d+)/i);
  const rwFromUsername = username.match(/RW[\s._-]*(\d+)/i);
  const rwNumber = rwFromWilayah?.[1] ?? rwFromUsername?.[1];
  const rwSegment = rwNumber
    ? `RW-${rwNumber.padStart(2, "0")}`
    : "LAINNYA";

  const rtFromUsername = username.match(/RT[\s._-]*(\d+)/i);
  const isRwAccount = /^\s*RW[\s._-]*\d+/i.test(username);

  let leafSegment: string;
  if (isRwAccount) {
    leafSegment = `${rwSegment}-UMUM`;
  } else if (rtFromUsername?.[1]) {
    leafSegment = `RT-${rtFromUsername[1].padStart(2, "0")}`;
  } else {
    leafSegment =
      username
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "PENGUSUL";
  }

  return { rwSegment, leafSegment };
}

export function buildProposalPhotoFolder(
  username: string,
  wilayah: string,
  year = new Date().getFullYear()
): { folder: string; rwSegment: string; leafSegment: string } {
  const { rwSegment, leafSegment } = resolveRwAndRtFolderSegments(username, wilayah);
  return {
    folder: `${CLOUDINARY_ROOT_FOLDER}/${year}/${rwSegment}/${leafSegment}`,
    rwSegment,
    leafSegment,
  };
}

function slugifyJudul(text?: string): string {
  if (!text) return "usulan";
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36);
  return slug || "usulan";
}

function formatCompactTimestamp(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${yyyy}${mm}${dd}-${hh}${min}`;
}

export function createSignedUploadParams(
  username: string,
  wilayah: string,
  options?: { judul?: string; roleLabel?: "utama" | "tambahan" }
) {
  const { cloudinary: cld, creds } = getConfiguredCloudinary();
  const now = new Date();
  const year = now.getFullYear();
  const timestamp = Math.floor(now.getTime() / 1000);
  const { folder, rwSegment, leafSegment } = buildProposalPhotoFolder(
    username,
    wilayah,
    year
  );
  const allowedFormats = "jpg,jpeg,png,webp";

  const roleTag = options?.roleLabel === "tambahan" ? "tambahan" : "utama";
  const slug = slugifyJudul(options?.judul);
  const shortId = crypto.randomUUID().slice(0, 4);
  const publicId = `${leafSegment}_${formatCompactTimestamp(now)}_${slug}_${roleTag}_${shortId}`;
  const tags = `musrenbang-${year},${rwSegment},${leafSegment},${roleTag}`;

  const paramsToSign = {
    allowed_formats: allowedFormats,
    folder,
    public_id: publicId,
    tags,
    timestamp,
  };

  const signature = cld.utils.api_sign_request(paramsToSign, creds.apiSecret);

  return {
    signature,
    timestamp,
    folder,
    publicId,
    tags,
    allowedFormats,
    cloudName: creds.cloudName,
    apiKey: creds.apiKey,
  };
}

export async function enrichProposalPhotosMetadata(input: {
  nomorRegister: string;
  judul: string;
  username: string;
  wilayah: string;
  photos: Array<{ cloudinaryPublicId: string; isPrimary: boolean }>;
}): Promise<void> {
  if (!isCloudinaryConfigured()) return;

  try {
    const { cloudinary: cld } = getConfiguredCloudinary();
    const year = new Date().getFullYear();
    const { rwSegment, leafSegment } = resolveRwAndRtFolderSegments(
      input.username,
      input.wilayah
    );

    const realPublicIds = input.photos
      .map((p) => p.cloudinaryPublicId)
      .filter((id) => id && !id.startsWith("seed/"));

    if (realPublicIds.length === 0) return;

    await Promise.all([
      cld.uploader.add_tag(input.nomorRegister, realPublicIds, {
        resource_type: "image",
      }),
      ...input.photos
        .filter((p) => p.cloudinaryPublicId && !p.cloudinaryPublicId.startsWith("seed/"))
        .map((p) => {
          const safeTitle = input.judul
            .replace(/[/\\;?#%&|]+/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 60);
          return cld.uploader.explicit(p.cloudinaryPublicId, {
            type: "upload",
            resource_type: "image",
            display_name: `${input.nomorRegister} - ${safeTitle} (${
              p.isPrimary ? "Utama" : "Tambahan"
            })`,
            context: `nomor_register=${input.nomorRegister}|wilayah=${leafSegment}|rw=${rwSegment}|tahun=${year}`,
          });
        }),
    ]);
  } catch (error) {
    console.error("Non-blocking Cloudinary metadata enrich warning:", error);
  }
}

export async function deleteCloudinaryImage(
  publicId: string | null | undefined
): Promise<void> {
  if (!publicId || publicId.startsWith("seed/") || !isCloudinaryConfigured()) {
    return;
  }
  try {
    const { cloudinary: cld } = getConfiguredCloudinary();
    await cld.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    console.error("Failed to delete Cloudinary image:", publicId, error);
  }
}

export function isValidCloudinaryPhotoUrl(url: string): boolean {
  if (url.startsWith("/images/")) return true;
  if (!url.startsWith("https://res.cloudinary.com/")) return false;
  const creds = parseCloudinaryCreds();
  if (creds?.cloudName) {
    return url.startsWith(`https://res.cloudinary.com/${creds.cloudName}/`);
  }
  return true;
}
