import { NextResponse } from "next/server";
import { getRequestClientInfo, requireSession } from "@/lib/auth";
import { createRtUserSchema } from "@/lib/validations/user.schema";
import { createRtAccount, listRtAccounts } from "@/services/user.service";

export async function GET() {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya Admin Kelurahan yang dapat mengakses daftar akun RT/RW." },
      { status: 403 }
    );
  }

  try {
    const users = await listRtAccounts();
    return NextResponse.json({ users });
  } catch (error) {
    console.error("GET /api/users error:", error);
    return NextResponse.json({ error: "Gagal mengambil daftar akun RT/RW." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya Admin Kelurahan yang dapat menambahkan akun RT/RW." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createRtUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data akun RT/RW tidak valid." },
        { status: 400 }
      );
    }

    const clientInfo = await getRequestClientInfo();
    const user = await createRtAccount(parsed.data, {
      userId: session.userId,
      username: session.username,
      role: session.role,
      ipAddress: clientInfo.ipAddress,
      userAgent: clientInfo.userAgent,
    });

    return NextResponse.json(
      {
        message: `Akun wilayah ${user.username} berhasil dibuat.`,
        user,
      },
      { status: 201 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menambahkan akun RT/RW baru.";
    const status = message.includes("sudah terdaftar") ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
