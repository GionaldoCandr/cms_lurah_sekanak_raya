import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validations/auth.schema";
import { authenticateUser } from "@/services/user.service";
import {
  getRequestClientInfo,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        {
          error:
            "DATABASE_URL belum diatur pada Environment Variables server. Silakan tambahkan lalu Redeploy.",
        },
        { status: 500 }
      );
    }

    if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
      return NextResponse.json(
        {
          error:
            "JWT_SECRET belum diatur pada Environment Variables server. Silakan tambahkan lalu Redeploy.",
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data login tidak valid.",
        },
        { status: 400 }
      );
    }

    const clientInfo = await getRequestClientInfo();
    const authResult = await authenticateUser(
      parsed.data.username,
      parsed.data.password,
      clientInfo
    );

    if (!authResult.ok) {
      const status = "rateLimited" in authResult && authResult.rateLimited ? 429 : 401;
      return NextResponse.json({ error: authResult.reason }, { status });
    }

    const token = await signSessionToken({
      userId: authResult.user.id,
      username: authResult.user.username,
      role: authResult.user.role,
      wilayah: authResult.user.wilayah,
      namaKetua: authResult.user.namaKetua,
      tokenVersion: authResult.user.tokenVersion,
    });

    const response = NextResponse.json({
      user: {
        id: authResult.user.id,
        username: authResult.user.username,
        role: authResult.user.role,
        wilayah: authResult.user.wilayah,
        namaKetua: authResult.user.namaKetua,
        noHp: authResult.user.noHp,
      },
      redirectTo: authResult.user.role === "ADMIN" ? "/admin" : "/portal",
    });

    response.cookies.set({
      ...getSessionCookieOptions(),
      value: token,
    });

    return response;
  } catch (error) {
    console.error("Login API error:", error);
    const errCode =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code || "")
        : "";
    const detailHint = errCode ? ` (Kode: ${errCode})` : "";
    return NextResponse.json(
      {
        error: `Terjadi kesalahan koneksi database/server saat login${detailHint}.`,
      },
      { status: 500 }
    );
  }
}
