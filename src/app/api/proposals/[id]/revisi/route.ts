import { NextResponse } from "next/server";
import { getRequestClientInfo, requireSession } from "@/lib/auth";
import {
  deleteCloudinaryImage,
  enrichProposalPhotosMetadata,
} from "@/lib/cloudinary";
import { reviseProposalSchema } from "@/lib/validations/proposal.schema";
import { getProposalById, reviseProposalByRt } from "@/services/proposal.service";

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

  let newUploadedIds: string[] = [];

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

    const body = await request.json();
    const parsed = reviseProposalSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data revisi usulan tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    newUploadedIds = [
      ...(parsed.data.replacePrimaryPhoto
        ? [parsed.data.replacePrimaryPhoto.cloudinaryPublicId]
        : []),
      ...(parsed.data.addExtraPhotos ?? []).map((p) => p.cloudinaryPublicId),
    ];

    const clientInfo = await getRequestClientInfo();
    const result = await reviseProposalByRt(
      id,
      session.userId,
      {
        judul: parsed.data.judul,
        kategori: parsed.data.kategori,
        alamatLokasi: parsed.data.alamatLokasi,
        volumeSatuan: parsed.data.volumeSatuan,
        dimensi: parsed.data.dimensi,
        deskripsi: parsed.data.deskripsi,
        replacePrimaryPhoto: parsed.data.replacePrimaryPhoto,
        addExtraPhotos: parsed.data.addExtraPhotos,
        removePhotoIds: parsed.data.removePhotoIds,
      },
      {
        userId: session.userId,
        username: session.username,
        role: session.role,
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
      }
    );

    await Promise.all([
      ...result.obsoleteCloudinaryIds.map((pid) => deleteCloudinaryImage(pid)),
      enrichProposalPhotosMetadata({
        nomorRegister: result.proposal.nomorRegister,
        judul: result.proposal.judul,
        username: session.username,
        wilayah: session.wilayah,
        photos: result.proposal.photos.map((p) => ({
          cloudinaryPublicId: p.cloudinaryPublicId,
          isPrimary: p.isPrimary,
        })),
      }),
    ]);

    return NextResponse.json({
      message: `Hasil revisi berkas ${result.proposal.nomorRegister} berhasil dikirim ulang dan kini Menunggu Verifikasi.`,
      proposal: result.proposal,
    });
  } catch (error) {
    await Promise.all(newUploadedIds.map((pid) => deleteCloudinaryImage(pid)));
    const message =
      error instanceof Error
        ? error.message
        : "Gagal menyimpan revisi berkas usulan.";
    const isClientError =
      message.includes("PENTING") ||
      message.includes("Wajib") ||
      message.includes("Perlu Revisi");

    return NextResponse.json(
      { error: message },
      { status: isClientError ? 400 : 500 }
    );
  }
}
