import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";

export const SESSION_COOKIE_NAME = "emusrenbang_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 hours

export type SessionRole = "ADMIN" | "RT_RW";

export interface SessionPayload {
  userId: string;
  username: string;
  role: SessionRole;
  wilayah: string;
  namaKetua: string;
  tokenVersion: number;
}

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET environment variable must be set in production.");
    }
    return new TextEncoder().encode("dev-only-insecure-emusrenbang-sekanak-raya-key");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    username: payload.username,
    role: payload.role,
    wilayah: payload.wilayah,
    namaKetua: payload.namaKetua,
    tokenVersion: payload.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.userId !== "string" ||
      typeof payload.username !== "string" ||
      (payload.role !== "ADMIN" && payload.role !== "RT_RW") ||
      typeof payload.wilayah !== "string" ||
      typeof payload.namaKetua !== "string"
    ) {
      return null;
    }

    const tokenVersion =
      typeof payload.tokenVersion === "number" ? payload.tokenVersion : 1;

    return {
      userId: payload.userId,
      username: payload.username,
      role: payload.role,
      wilayah: payload.wilayah,
      namaKetua: payload.namaKetua,
      tokenVersion,
    };
  } catch {
    return null;
  }
}
