import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validations/auth.schema";
import { authenticateUser } from "@/services/user.service";
import { getSessionCookieOptions, signSessionToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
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
    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat proses login." },
      { status: 500 }
    );
  }
}
