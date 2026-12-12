import fs from "node:fs/promises";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createSeedFallbackPdf,
  createSeedFallbackPng,
  isRemoteBlobUrl,
  resolveSafeUploadPath,
} from "@/lib/upload";
import { findProposalByStoredFilename } from "@/services/proposal.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const session = await requireSession(["ADMIN", "RT_RW"]);
  if (!session) {
    return NextResponse.json(
      { error: "Silakan login untuk mengakses berkas." },
      { status: 401 }
    );
  }

  const { filename } = await context.params;
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode");
  const queryUrl = searchParams.get("url");

  // Support both /api/files/blob?url=https://... and /api/files/<storedFilenameOrEncodedUrl>
  const targetRef =
    filename === "blob" && queryUrl ? queryUrl.trim() : filename;

  const isRemote = isRemoteBlobUrl(targetRef);
  if (!isRemote && !resolveSafeUploadPath(targetRef)) {
    return NextResponse.json(
      { error: "Nama berkas atau URL tidak valid." },
      { status: 400 }
    );
  }

  const proposal = await findProposalByStoredFilename(targetRef);
  if (!proposal) {
    return NextResponse.json(
      { error: "Berkas tidak terdaftar pada sistem." },
      { status: 404 }
    );
  }

  if (session.role === "RT_RW" && proposal.userId !== session.userId) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin mengunduh berkas wilayah lain." },
      { status: 403 }
    );
  }

  const matchedAttachment = proposal.attachments?.[0];
  const isMainFile = proposal.filePath === targetRef;
  const isFotoFile = proposal.fotoPath === targetRef;
  const downloadName = isMainFile
    ? proposal.fileName
    : isFotoFile
    ? proposal.fotoName || "foto-lokasi.png"
    : matchedAttachment?.fileName || "lampiran";
  const mimeType = isMainFile
    ? proposal.fileMimeType
    : isFotoFile
    ? proposal.fotoMimeType || "application/octet-stream"
    : matchedAttachment?.fileMimeType || "application/octet-stream";

  const canPreviewInline =
    mode === "preview" &&
    (mimeType === "application/pdf" || mimeType.startsWith("image/"));

  const safeHeaderFileName = downloadName.replace(/["\r\n]/g, "");
  const disposition = canPreviewInline
    ? `inline; filename="${safeHeaderFileName}"`
    : `attachment; filename="${safeHeaderFileName}"`;

  // 1. Jika tersimpan sebagai URL Vercel Blob, ambil dan teruskan dengan hak akses & nama file asli
  if (isRemote) {
    try {
      const upstream = await fetch(targetRef, { cache: "no-store" });
      if (!upstream.ok) {
        return NextResponse.json(
          { error: "Berkas tidak dapat diakses di Vercel Blob." },
          { status: 404 }
        );
      }
      const arrayBuf = await upstream.arrayBuffer();
      return new Response(new Uint8Array(arrayBuf), {
        status: 200,
        headers: {
          "Content-Type": mimeType,
          "Content-Disposition": disposition,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      });
    } catch {
      return NextResponse.redirect(targetRef);
    }
  }

  // 2. Fallback penyimpanan lokal (development / single-VPS)
  const safePath = resolveSafeUploadPath(targetRef)!;
  try {
    const fileBuffer = await fs.readFile(safePath);
    return new Response(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": disposition,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    // 3. Fallback penyimpanan biner di database PostgreSQL (untuk deployment Vercel tanpa Vercel Blob)
    const dbFile = await prisma.uploadedFile.findUnique({
      where: { storedName: targetRef },
      select: { data: true, mimeType: true },
    });
    if (dbFile) {
      return new Response(new Uint8Array(dbFile.data), {
        status: 200,
        headers: {
          "Content-Type": dbFile.mimeType || mimeType,
          "Content-Disposition": disposition,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      });
    }

    // 4. Fallback dinamis untuk berkas dummy hasil seed pada Vercel Serverless (ephemeral FS)
    if (targetRef.startsWith("seed_")) {
      const fallbackBytes =
        mimeType === "application/pdf"
          ? createSeedFallbackPdf(proposal.judul, proposal.nomorRegister)
          : createSeedFallbackPng();
      return new Response(new Uint8Array(fallbackBytes), {
        status: 200,
        headers: {
          "Content-Type": mimeType,
          "Content-Disposition": disposition,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      });
    }

    return NextResponse.json(
      { error: "Berkas fisik tidak ditemukan di penyimpanan server." },
      { status: 404 }
    );
  }
}
