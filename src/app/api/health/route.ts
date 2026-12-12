import { NextResponse } from "next/server";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const env = {
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
    hasJwtSecret: Boolean(process.env.JWT_SECRET?.trim()),
    hasCloudinary: isCloudinaryConfigured(),
  };

  if (!env.hasDatabaseUrl) {
    return NextResponse.json(
      {
        ok: false,
        env,
        db: { connected: false, errorCode: "MISSING_DATABASE_URL" },
      },
      { status: 503 }
    );
  }

  try {
    const userCount = await prisma.user.count();
    return NextResponse.json({
      ok: env.hasDatabaseUrl && env.hasJwtSecret && env.hasCloudinary,
      env,
      db: { connected: true, userCount },
    });
  } catch (error) {
    const errorCode =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code || "DB_ERROR")
        : "DB_ERROR";
    return NextResponse.json(
      {
        ok: false,
        env,
        db: { connected: false, errorCode },
      },
      { status: 503 }
    );
  }
}
