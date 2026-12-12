import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import {
  createSignedUploadParams,
  isCloudinaryConfigured,
} from "@/lib/cloudinary";

const signatureRequestSchema = z
  .object({
    judul: z.string().trim().max(180).optional(),
    roleLabel: z.enum(["utama", "tambahan"]).optional(),
  })
  .optional();

export async function POST(request: Request) {
  const session = await requireSession(["RT_RW"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya akun RT/RW terautentikasi yang dapat mengunggah foto lokasi." },
      { status: 403 }
    );
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Penyimpanan foto Cloudinary belum dikonfigurasi pada server (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).",
      },
      { status: 503 }
    );
  }

  try {
    let options: { judul?: string; roleLabel?: "utama" | "tambahan" } = {};
    try {
      const rawBody = await request.text();
      if (rawBody.trim()) {
        const parsed = signatureRequestSchema.safeParse(JSON.parse(rawBody));
        if (parsed.success && parsed.data) {
          options = parsed.data;
        }
      }
    } catch {
      // Abaikan jika body kosong atau bukan JSON
    }

    const signed = createSignedUploadParams(
      session.username,
      session.wilayah,
      options
    );
    return NextResponse.json(signed);
  } catch (error) {
    console.error("POST /api/uploads/signature error:", error);
    return NextResponse.json(
      { error: "Gagal membuat signature upload Cloudinary." },
      { status: 500 }
    );
  }
}
