import { NextResponse } from "next/server";
import { getRequestClientInfo, requireSession } from "@/lib/auth";
import { verifyProposalSchema } from "@/lib/validations/proposal.schema";
import { getProposalById, verifyProposalById } from "@/services/proposal.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession(["ADMIN", "RT_RW"]);
  if (!session) {
    return NextResponse.json({ error: "Autentikasi diperlukan." }, { status: 401 });
  }

  const { id } = await context.params;
  const proposal = await getProposalById(id);

  if (!proposal) {
    return NextResponse.json({ error: "Usulan tidak ditemukan." }, { status: 404 });
  }

  if (session.role === "RT_RW" && proposal.userId !== session.userId) {
    return NextResponse.json({ error: "Anda tidak memiliki akses ke berkas ini." }, { status: 403 });
  }

  return NextResponse.json({ proposal });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya Admin Kelurahan yang dapat memverifikasi usulan." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const existing = await getProposalById(id);
    if (!existing) {
      return NextResponse.json({ error: "Berkas usulan tidak ditemukan." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = verifyProposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data verifikasi tidak valid." },
        { status: 400 }
      );
    }

    const clientInfo = await getRequestClientInfo();
    const updated = await verifyProposalById(
      id,
      {
        status: parsed.data.status,
        catatanAdmin: parsed.data.catatanAdmin,
      },
      {
        userId: session.userId,
        username: session.username,
        role: session.role,
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
      }
    );

    return NextResponse.json({
      message: `Status berkas ${updated.nomorRegister} berhasil diperbarui.`,
      proposal: updated,
    });
  } catch (error) {
    console.error("PATCH /api/proposals/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status verifikasi usulan." },
      { status: 500 }
    );
  }
}
