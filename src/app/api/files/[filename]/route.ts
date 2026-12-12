import fs from "node:fs/promises";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { resolveSafeUploadPath } from "@/lib/upload";
import { findProposalByStoredFilename } from "@/services/proposal.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const session = await requireSession(["ADMIN", "RT_RW"]);
  if (!session) {
    return NextResponse.json({ error: "Silakan login untuk mengakses berkas." }, { status: 401 });
  }

  const { filename } = await context.params;
  const safePath = resolveSafeUploadPath(filename);
  if (!safePath) {
    return NextResponse.json({ error: "Nama berkas tidak valid." }, { status: 400 });
  }

  const proposal = await findProposalByStoredFilename(filename);
  if (!proposal) {
    return NextResponse.json({ error: "Berkas tidak terdaftar pada sistem." }, { status: 404 });
  }

  if (session.role === "RT_RW" && proposal.userId !== session.userId) {
    return NextResponse.json(
      { error: "Anda tidak memiliki izin mengunduh berkas wilayah lain." },
      { status: 403 }
    );
  }

  try {
    const fileBuffer = await fs.readFile(safePath);
    const matchedAttachment = proposal.attachments?.[0];
    const isMainFile = proposal.filePath === filename;
    const isFotoFile = proposal.fotoPath === filename;
    const downloadName = isMainFile
      ? proposal.fileName
      : isFotoFile
      ? proposal.fotoName || filename
      : matchedAttachment?.fileName || filename;
    const mimeType = isMainFile
      ? proposal.fileMimeType
      : isFotoFile
      ? proposal.fotoMimeType || "application/octet-stream"
      : matchedAttachment?.fileMimeType || "application/octet-stream";

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode");
    const canPreviewInline =
      mode === "preview" &&
      (mimeType === "application/pdf" || mimeType.startsWith("image/"));

    const disposition = canPreviewInline
      ? `inline; filename="${downloadName.replace(/"/g, "")}"`
      : `attachment; filename="${downloadName.replace(/"/g, "")}"`;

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
    return NextResponse.json(
      { error: "Berkas fisik tidak ditemukan di penyimpanan server." },
      { status: 404 }
    );
  }
}
