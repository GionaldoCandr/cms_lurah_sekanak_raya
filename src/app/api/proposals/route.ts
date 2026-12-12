import { AttachmentKind } from "@prisma/client";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { createProposalSchema } from "@/lib/validations/proposal.schema";
import { deleteStoredFile, saveUploadedFile } from "@/lib/upload";
import {
  type AttachmentInput,
  createProposalWithRegisterNumber,
  getProposalsForUser,
  listProposalsForAdmin,
} from "@/services/proposal.service";

export async function GET(request: Request) {
  const session = await requireSession(["ADMIN", "RT_RW"]);
  if (!session) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  try {
    if (session.role === "ADMIN") {
      const { searchParams } = new URL(request.url);
      const proposals = await listProposalsForAdmin({
        search: searchParams.get("search") ?? undefined,
        status: searchParams.get("status") ?? undefined,
        wilayahUsername: searchParams.get("wilayah") ?? undefined,
      });
      return NextResponse.json({ proposals });
    }

    const result = await getProposalsForUser(session.userId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/proposals error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data usulan Musrenbang." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await requireSession(["RT_RW"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya akun RT/RW yang terautentikasi yang dapat mengirim usulan." },
      { status: 403 }
    );
  }

  const savedDiskPaths: string[] = [];

  try {
    const formData = await request.formData();

    const rawInput = {
      judul: formData.get("judul"),
      kategori: formData.get("kategori"),
      lokasi: formData.get("lokasi"),
      estimasiAnggaran: formData.get("estimasiAnggaran"),
      deskripsi: formData.get("deskripsi"),
    };

    const parsed = createProposalSchema.safeParse(rawInput);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.errors[0]?.message || "Input formulir usulan tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const proposalFile = formData.get("file");
    if (!(proposalFile instanceof File) || proposalFile.size === 0) {
      return NextResponse.json(
        {
          error:
            "PENTING: Wajib melampirkan file usulan/proposal (Excel/PDF/Word/Gambar, maks. 5 MB).",
        },
        { status: 400 }
      );
    }

    const fotoFile = formData.get("foto");
    if (!(fotoFile instanceof File) || fotoFile.size === 0) {
      return NextResponse.json(
        {
          error:
            "PENTING: Wajib melampirkan foto bukti kondisi lokasi lapangan (JPG/PNG, maks. 5 MB).",
        },
        { status: 400 }
      );
    }

    const storedProposal = await saveUploadedFile(proposalFile, "proposal", "proposal");
    savedDiskPaths.push(storedProposal.filePath);

    const storedFoto = await saveUploadedFile(fotoFile, "foto", "image");
    savedDiskPaths.push(storedFoto.filePath);

    const extraEntries = formData.getAll("additionalFiles");
    const extraAttachments: AttachmentInput[] = [];
    for (const entry of extraEntries) {
      if (entry instanceof File && entry.size > 0) {
        const storedExtra = await saveUploadedFile(entry, "pendukung", "proposal");
        savedDiskPaths.push(storedExtra.filePath);
        extraAttachments.push({
          kind: AttachmentKind.PENDUKUNG,
          fileName: storedExtra.fileName,
          filePath: storedExtra.filePath,
          fileMimeType: storedExtra.fileMimeType,
          fileSize: storedExtra.size,
        });
      }
    }

    const created = await createProposalWithRegisterNumber({
      userId: session.userId,
      judul: parsed.data.judul,
      kategori: parsed.data.kategori,
      lokasi: parsed.data.lokasi,
      estimasiAnggaran: parsed.data.estimasiAnggaran,
      deskripsi: parsed.data.deskripsi,
      fileName: storedProposal.fileName,
      filePath: storedProposal.filePath,
      fileMimeType: storedProposal.fileMimeType,
      fileSize: storedProposal.size,
      fotoName: storedFoto.fileName,
      fotoPath: storedFoto.filePath,
      fotoMimeType: storedFoto.fileMimeType,
      fotoSize: storedFoto.size,
      extraAttachments,
    });

    return NextResponse.json(
      {
        message: `Usulan berhasil dikirim dan teregister dengan nomor ${created.nomorRegister}.`,
        proposal: created,
      },
      { status: 201 }
    );
  } catch (error) {
    await Promise.all(savedDiskPaths.map((p) => deleteStoredFile(p)));

    const message =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat menyimpan berkas usulan.";
    const isValidationError =
      message.includes("Format") ||
      message.includes("Ukuran") ||
      message.includes("Isi berkas") ||
      message.includes("MIME") ||
      message.includes("Berkas tidak");

    return NextResponse.json({ error: message }, { status: isValidationError ? 400 : 500 });
  }
}
