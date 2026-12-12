import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { listProposalsForAdmin } from "@/services/proposal.service";
import { listRtAccounts } from "@/services/user.service";
import { ProposalsManager } from "@/components/admin/ProposalsManager";

export const dynamic = "force-dynamic";

export default async function AdminUsulanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/portal");

  const resolvedParams = await searchParams;
  const initialWilayah =
    typeof resolvedParams.wilayah === "string" ? resolvedParams.wilayah : "ALL";

  const [proposals, rtUsers] = await Promise.all([
    listProposalsForAdmin(),
    listRtAccounts(),
  ]);

  const serializedProposals = proposals.map((p) => ({
    id: p.id,
    nomorRegister: p.nomorRegister,
    judul: p.judul,
    kategori: p.kategori,
    lokasi: p.lokasi,
    estimasiAnggaran: p.estimasiAnggaran,
    deskripsi: p.deskripsi,
    fileName: p.fileName,
    filePath: p.filePath,
    fileMimeType: p.fileMimeType,
    fotoName: p.fotoName,
    fotoPath: p.fotoPath,
    fotoMimeType: p.fotoMimeType,
    status: p.status,
    catatanAdmin: p.catatanAdmin,
    revisedAt: p.revisedAt ? p.revisedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
    user: p.user,
    attachments: p.attachments.map((att) => ({
      id: att.id,
      kind: att.kind,
      fileName: att.fileName,
      filePath: att.filePath,
      fileMimeType: att.fileMimeType,
    })),
  }));

  const wilayahOptions = rtUsers.map((u) => ({
    username: u.username,
    wilayah: u.wilayah,
  }));

  return (
    <div className="fade-in">
      <ProposalsManager
        initialProposals={serializedProposals}
        wilayahOptions={wilayahOptions}
        initialWilayahFilter={initialWilayah}
      />
    </div>
  );
}
