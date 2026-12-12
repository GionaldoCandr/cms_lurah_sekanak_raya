import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import {
  listAvailableProposalYears,
  listProposalsForAdmin,
} from "@/services/proposal.service";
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
  const currentYear = String(new Date().getFullYear());

  const [{ proposals, meta }, rtUsers, availableYears] = await Promise.all([
    listProposalsForAdmin({
      page: 1,
      limit: 15,
      tahun: currentYear,
      wilayahUsername: initialWilayah !== "ALL" ? initialWilayah : undefined,
    }),
    listRtAccounts(),
    listAvailableProposalYears(),
  ]);

  const serializedProposals = proposals.map((p) => ({
    id: p.id,
    nomorRegister: p.nomorRegister,
    tahunAnggaran: p.tahunAnggaran,
    judul: p.judul,
    kategori: p.kategori,
    alamatLokasi: p.alamatLokasi,
    volumeSatuan: p.volumeSatuan,
    dimensi: p.dimensi,
    deskripsi: p.deskripsi,
    status: p.status,
    catatanAdmin: p.catatanAdmin,
    revisedAt: p.revisedAt ? p.revisedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
    user: p.user,
    photos: p.photos.map((ph) => ({
      id: ph.id,
      secureUrl: ph.secureUrl,
      fileName: ph.fileName,
      mimeType: ph.mimeType,
      bytes: ph.bytes,
      isPrimary: ph.isPrimary,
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
        initialMeta={meta}
        wilayahOptions={wilayahOptions}
        availableYears={availableYears}
        initialYear={currentYear}
        initialWilayahFilter={initialWilayah}
      />
    </div>
  );
}
