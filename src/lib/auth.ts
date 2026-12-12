import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  type SessionPayload,
  type SessionRole,
  signSessionToken,
  verifySessionToken,
} from "./session-token";

export {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
  type SessionRole,
};

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 10);
}

export async function verifyPassword(plainPassword: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash);
}

/**
 * Verifies the JWT cookie AND checks live account status & tokenVersion against PostgreSQL
 * so password resets or deactivations immediately revoke existing sessions.
 */
export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = await verifySessionToken(token);
  if (!decoded) return null;

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        username: true,
        role: true,
        wilayah: true,
        namaKetua: true,
        isActive: true,
        tokenVersion: true,
      },
    });

    if (!dbUser || !dbUser.isActive || dbUser.tokenVersion !== decoded.tokenVersion) {
      return null;
    }

    return {
      userId: dbUser.id,
      username: dbUser.username,
      role: dbUser.role,
      wilayah: dbUser.wilayah,
      namaKetua: dbUser.namaKetua,
      tokenVersion: dbUser.tokenVersion,
    };
  } catch {
    return null;
  }
}

export async function requireSession(allowedRoles?: SessionRole[]): Promise<SessionPayload | null> {
  const session = await getCurrentSession();
  if (!session) return null;
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    return null;
  }
  return session;
}

export function getSessionCookieOptions() {
  const forceSecure =
    process.env.COOKIE_SECURE === "true" || process.env.VERCEL === "1";
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: forceSecure,
  };
}

export async function getRequestClientInfo(): Promise<{
  ipAddress: string;
  userAgent: string;
}> {
  const hdrs = await headers();
  const forwardedFor = hdrs.get("x-forwarded-for");
  const realIp = hdrs.get("x-real-ip");
  const ipAddress =
    forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "unknown";
  const userAgent = (hdrs.get("user-agent") || "unknown").slice(0, 250);
  return { ipAddress, userAgent };
}
