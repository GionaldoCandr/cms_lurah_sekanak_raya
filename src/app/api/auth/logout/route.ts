import { NextResponse } from "next/server";
import {
  getCurrentSession,
  getRequestClientInfo,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { writeAuditLog } from "@/services/audit.service";

export async function POST() {
  try {
    const session = await getCurrentSession();
    if (session) {
      const clientInfo = await getRequestClientInfo();
      await writeAuditLog({
        actorId: session.userId,
        actorName: session.username,
        actorRole: session.role,
        action: "LOGOUT",
        entityType: "Auth",
        entityId: session.userId,
        summary: `Pengguna ${session.username} keluar dari sistem.`,
        ipAddress: clientInfo.ipAddress,
        userAgent: clientInfo.userAgent,
      });
    }
  } catch {
    // Tetap lanjutkan penghapusan cookie saat logout
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
