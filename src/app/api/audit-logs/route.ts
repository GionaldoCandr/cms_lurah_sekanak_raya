import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { listAuditLogs } from "@/services/audit.service";

const auditQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().trim().max(50).optional(),
  search: z.string().trim().max(100).optional(),
});

export async function GET(request: Request) {
  const session = await requireSession(["ADMIN"]);
  if (!session) {
    return NextResponse.json(
      { error: "Hanya Admin Kelurahan yang dapat melihat Audit Log." },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const parsed = auditQuerySchema.safeParse({
      page: searchParams.get("page") ?? 1,
      limit: searchParams.get("limit") ?? 20,
      action: searchParams.get("action") ?? undefined,
      search: searchParams.get("search") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter query Audit Log tidak valid." },
        { status: 400 }
      );
    }

    const result = await listAuditLogs(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/audit-logs error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil riwayat Audit Log." },
      { status: 500 }
    );
  }
}
