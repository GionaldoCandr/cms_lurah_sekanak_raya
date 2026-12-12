import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { listAuditLogs } from "@/services/audit.service";
import { AuditLogViewer } from "@/components/admin/AuditLogViewer";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/portal");

  const { items, meta } = await listAuditLogs({ page: 1, limit: 20 });

  const serialized = items.map((item) => ({
    id: item.id,
    actorName: item.actorName,
    actorRole: item.actorRole,
    action: item.action,
    entityType: item.entityType,
    entityId: item.entityId,
    summary: item.summary,
    ipAddress: item.ipAddress,
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <div className="fade-in">
      <AuditLogViewer initialLogs={serialized} initialMeta={meta} />
    </div>
  );
}
