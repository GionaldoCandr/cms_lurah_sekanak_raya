import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { listRtAccounts } from "@/services/user.service";
import { RtAccountManager } from "@/components/admin/RtAccountManager";

export const dynamic = "force-dynamic";

export default async function AdminAkunRtPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/portal");

  const users = await listRtAccounts();

  const serialized = users.map((u) => ({
    id: u.id,
    username: u.username,
    wilayah: u.wilayah,
    namaKetua: u.namaKetua,
    noHp: u.noHp,
    isActive: u.isActive,
    proposalCount: u.proposalCount,
  }));

  return (
    <div className="fade-in">
      <RtAccountManager initialUsers={serialized} />
    </div>
  );
}
