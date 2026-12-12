import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validations/auth.schema";
import { authenticateUser } from "@/services/user.service";
import { getSessionCookieOptions, signSessionToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        {
          error:
            "DATABASE_URL belum diatur pada Environment Variables server Vercel (Production). Silakan tambahkan lalu Redeploy.",
        },
        { status: 500 }
      );
    }

    if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
      return NextResponse.json(
        {
          error:
            "JWT_SECRET belum diatur pada Environment Variables server Vercel (Production). Silakan tambahkan lalu Redeploy.",
        },
        { status: 500 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.errors[0]?.message || "Data login tidak valid.",
        },
        { status: 400 }
      );
    }

    const authResult = await authenticateUser(parsed.data.username, parsed.data.password);
    if (!authResult.ok) {
      return NextResponse.json({ error: authResult.reason }, { status: 401 });
    }

    const token = await signSessionToken({
      userId: authResult.user.id,
      username: authResult.user.username,
      role: authResult.user.role,
      wilayah: authResult.user.wilayah,
      namaKetua: authResult.user.namaKetua,
    });

    const response = NextResponse.json({
      user: authResult.user,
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
        error: `Terjadi kesalahan koneksi database/server saat login${detailHint}. Pastikan DATABASE_URL & JWT_SECRET aktif di Vercel lalu Redeploy.`,
      },
      { status: 500 }
    );
  }
}
