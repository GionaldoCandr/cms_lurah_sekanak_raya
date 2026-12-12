import { AttachmentKind } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { createProposalSchema } from "@/lib/validations/proposal.schema";
import { deleteStoredFile, saveUploadedFile } from "@/lib/upload";
import {
  type AttachmentInput,
  getProposalById,
  reviseProposalByRt,
} from "@/services/proposal.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession(["RT_RW"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya akun RT/RW yang dapat mengirim perbaikan usulan." },
      { status: 403 }
    );
  }

  const savedDiskPaths: string[] = [];

  try {
    const { id } = await context.params;
    const existing = await getProposalById(id);

    if (!existing) {
      return NextResponse.json({ error: "Usulan tidak ditemukan." }, { status: 404 });
    }
    if (existing.userId !== session.userId) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin mengubah usulan wilayah lain." },
        { status: 403 }
      );
    }
    if (existing.status !== "PERLU_REVISI") {
      return NextResponse.json(
        { error: "Usulan ini tidak berada dalam status Perlu Revisi." },
        { status: 400 }
      );
    }

    const formData = await request.formData();

    const parsed = createProposalSchema.safeParse({
      judul: formData.get("judul"),
      kategori: formData.get("kategori"),
      lokasi: formData.get("lokasi"),
      estimasiAnggaran: formData.get("estimasiAnggaran"),
      deskripsi: formData.get("deskripsi"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.errors[0]?.message || "Data revisi usulan tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const replaceProposalEntry = formData.get("file");
    let replaceFile: {
      fileName: string;
      filePath: string;
      fileMimeType: string;
      fileSize: number;
    } | null = null;
    if (replaceProposalEntry instanceof File && replaceProposalEntry.size > 0) {
      const stored = await saveUploadedFile(replaceProposalEntry, "proposal", "proposal");
      savedDiskPaths.push(stored.filePath);
      replaceFile = {
        fileName: stored.fileName,
        filePath: stored.filePath,
        fileMimeType: stored.fileMimeType,
        fileSize: stored.size,
      };
    }

    const replaceFotoEntry = formData.get("foto");
    let replaceFoto: {
      fileName: string;
      filePath: string;
      fileMimeType: string;
      fileSize: number;
    } | null = null;
    if (replaceFotoEntry instanceof File && replaceFotoEntry.size > 0) {
      const stored = await saveUploadedFile(replaceFotoEntry, "foto", "image");
      savedDiskPaths.push(stored.filePath);
      replaceFoto = {
        fileName: stored.fileName,
        filePath: stored.filePath,
        fileMimeType: stored.fileMimeType,
        fileSize: stored.size,
      };
    }

    const extraEntries = formData.getAll("additionalFiles");
    const additionalFiles: AttachmentInput[] = [];
    for (const entry of extraEntries) {
      if (entry instanceof File && entry.size > 0) {
        const storedExtra = await saveUploadedFile(entry, "pendukung", "proposal");
        savedDiskPaths.push(storedExtra.filePath);
        additionalFiles.push({
          kind: AttachmentKind.PENDUKUNG,
          fileName: storedExtra.fileName,
          filePath: storedExtra.filePath,
          fileMimeType: storedExtra.fileMimeType,
          fileSize: storedExtra.size,
        });
      }
    }

    let removeAttachmentIds: string[] = [];
    const removeRaw = formData.get("removeAttachmentIds");
    if (typeof removeRaw === "string" && removeRaw.trim()) {
      try {
        const parsedIds = JSON.parse(removeRaw);
        if (Array.isArray(parsedIds)) {
          removeAttachmentIds = parsedIds.filter(
            (v): v is string => typeof v === "string"
          );
        }
      } catch {
        // Ignore malformed optional removal array
      }
    }

    const result = await reviseProposalByRt(id, session.userId, {
      judul: parsed.data.judul,
      kategori: parsed.data.kategori,
      lokasi: parsed.data.lokasi,
      estimasiAnggaran: parsed.data.estimasiAnggaran,
      deskripsi: parsed.data.deskripsi,
      replaceFile,
      replaceFoto,
      additionalFiles,
      removeAttachmentIds,
    });

    await Promise.all(result.obsoleteDiskPaths.map((p) => deleteStoredFile(p)));

    return NextResponse.json({
      message: `Hasil revisi berkas ${result.proposal.nomorRegister} berhasil dikirim ulang dan kini Menunggu Verifikasi.`,
      proposal: result.proposal,
    });
  } catch (error) {
    await Promise.all(savedDiskPaths.map((p) => deleteStoredFile(p)));
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan revisi berkas usulan.";
    const isClientError =
      message.includes("Format") ||
      message.includes("Ukuran") ||
      message.includes("Isi berkas") ||
      message.includes("MIME") ||
      message.includes("PENTING") ||
      message.includes("Wajib") ||
      message.includes("Perlu Revisi");

    return NextResponse.json(
      { error: message },
      { status: isClientError ? 400 : 500 }
    );
  }
}
