import { NextResponse } from "next/server";
import { getRequestClientInfo, requireSession } from "@/lib/auth";
import {
  deleteCloudinaryImage,
  enrichProposalPhotosMetadata,
} from "@/lib/cloudinary";
import {
  createProposalSchema,
  proposalQuerySchema,
} from "@/lib/validations/proposal.schema";
import {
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
    const { searchParams } = new URL(request.url);
    const queryParsed = proposalQuerySchema.safeParse({
      page: searchParams.get("page") ?? 1,
      limit: searchParams.get("limit") ?? 15,
      search: searchParams.get("search") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      wilayah: searchParams.get("wilayah") ?? undefined,
      tahun: searchParams.get("tahun") ?? undefined,
      dateFrom: searchParams.get("dateFrom") ?? undefined,
      dateTo: searchParams.get("dateTo") ?? undefined,
    });

    if (!queryParsed.success) {
      return NextResponse.json(
        { error: "Parameter query pencarian/pagination tidak valid." },
        { status: 400 }
      );
    }

    const { page, limit, search, status, wilayah, tahun, dateFrom, dateTo } =
      queryParsed.data;

    if (session.role === "ADMIN") {
      const result = await listProposalsForAdmin({
        page,
        limit,
        search,
        status,
        wilayahUsername: wilayah,
        tahun,
        dateFrom,
        dateTo,
      });
      return NextResponse.json(result);
    }

    const result = await getProposalsForUser(session.userId, {
      page,
      limit,
      status,
      search,
    });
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

  let uploadedPublicIds: string[] = [];

  try {
    const body = await request.json();
    const parsed = createProposalSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Input formulir usulan tidak valid.",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    uploadedPublicIds = [
      parsed.data.primaryPhoto.cloudinaryPublicId,
      ...(parsed.data.extraPhotos ?? []).map((p) => p.cloudinaryPublicId),
    ];

    const clientInfo = await getRequestClientInfo();
    const created = await createProposalWithRegisterNumber(
      {
        userId: session.userId,
        judul: parsed.data.judul,
        kategori: parsed.data.kategori,
        alamatLokasi: parsed.data.alamatLokasi,
        volumeSatuan: parsed.data.volumeSatuan,
        dimensi: parsed.data.dimensi,
        deskripsi: parsed.data.deskripsi,
        primaryPhoto: parsed.data.primaryPhoto,
        extraPhotos: parsed.data.extraPhotos,
      },
      {
        userId: session.userId,
        username: session.username,
        role: session.role,
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
      }
    );

    await enrichProposalPhotosMetadata({
      nomorRegister: created.nomorRegister,
      judul: created.judul,
      username: session.username,
      wilayah: session.wilayah,
      photos: created.photos.map((p) => ({
        cloudinaryPublicId: p.cloudinaryPublicId,
        isPrimary: p.isPrimary,
      })),
    });

    return NextResponse.json(
      {
        message: `Usulan berhasil dikirim dan teregister dengan nomor ${created.nomorRegister}.`,
        proposal: created,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/proposals error:", error);
    await Promise.all(uploadedPublicIds.map((pid) => deleteCloudinaryImage(pid)));
    const message =
      error instanceof Error
        ? error.message
        : "Terjadi kesalahan saat menyimpan usulan.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
