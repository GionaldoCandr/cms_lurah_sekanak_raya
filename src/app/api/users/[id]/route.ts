import { NextResponse } from "next/server";
import { getRequestClientInfo, requireSession } from "@/lib/auth";
import { updateRtUserSchema } from "@/lib/validations/user.schema";
import { deleteRtAccount, updateRtAccount } from "@/services/user.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya Admin Kelurahan yang dapat mengubah akun RT/RW." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateRtUserSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pembaruan akun tidak valid." },
        { status: 400 }
      );
    }

    const clientInfo = await getRequestClientInfo();
    const user = await updateRtAccount(id, parsed.data, {
      userId: session.userId,
      username: session.username,
      role: session.role,
      ipAddress: clientInfo.ipAddress,
      userAgent: clientInfo.userAgent,
    });

    return NextResponse.json({
      message: `Data akun ${user.username} berhasil diperbarui.`,
      user,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal memperbarui akun RT/RW.";
    const status = message.includes("tidak ditemukan") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya Admin Kelurahan yang dapat menghapus akun RT/RW." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const clientInfo = await getRequestClientInfo();
    const result = await deleteRtAccount(id, {
      userId: session.userId,
      username: session.username,
      role: session.role,
      ipAddress: clientInfo.ipAddress,
      userAgent: clientInfo.userAgent,
    });

    return NextResponse.json({
      message: `Akun ${result.username} berhasil dihapus.`,
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghapus akun RT/RW.";
    const status = message.includes("tidak ditemukan") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
