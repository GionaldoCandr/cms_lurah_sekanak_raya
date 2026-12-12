import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { updateRtUserSchema } from "@/lib/validations/user.schema";
import { updateRtAccount } from "@/services/user.service";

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
        { error: parsed.error.errors[0]?.message || "Data pembaruan akun tidak valid." },
        { status: 400 }
      );
    }

    const user = await updateRtAccount(id, parsed.data);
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
