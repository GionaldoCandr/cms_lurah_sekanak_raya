import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const env = {
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
    hasJwtSecret: Boolean(process.env.JWT_SECRET?.trim()),
    hasBlobToken: Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim()),
    uploadMode: process.env.BLOB_READ_WRITE_TOKEN?.trim()
      ? "vercel-blob"
      : process.env.VERCEL || process.env.VERCEL_ENV
      ? "postgres-db"
      : "local-disk",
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
      ok: env.hasDatabaseUrl && env.hasJwtSecret,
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
