import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { getProposalById } from "@/services/proposal.service";
import { RevisionForm } from "@/components/portal/RevisionForm";
import { StatusBadge } from "@/components/portal/StatusBadge";

export const dynamic = "force-dynamic";

export default async function RevisiUsulanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "RT_RW") redirect("/admin");

  const { id } = await params;
  const proposal = await getProposalById(id);

  if (!proposal) {
    notFound();
  }

  if (proposal.userId !== session.userId) {
    redirect("/portal");
  }

  if (proposal.status !== "PERLU_REVISI") {
    return (
      <div className="max-w-2xl mx-auto space-y-5 fade-in">
        <Link
          href="/portal"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gov-800 hover:text-gov-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Riwayat Portal</span>
        </Link>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-gov-800 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-gov-100 text-gov-900 font-mono text-xs font-bold">
                {proposal.nomorRegister}
              </span>
              <StatusBadge status={proposal.status} />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 pt-1">
              Usulan Tidak Dalam Status Revisi
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Berkas <strong>{proposal.judul}</strong> saat ini tidak berstatus{" "}
              <em>Perlu Revisi</em> sehingga data dan lampiran bersifat terkunci.
            </p>
          </div>
          <Link
            href="/portal"
            className="inline-flex items-center justify-center min-h-[42px] px-5 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-sm font-semibold w-full sm:w-auto transition"
          >
            Kembali ke Daftar Usulan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 fade-in max-w-4xl">
      <div>
        <Link
          href="/portal"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gov-800 hover:text-gov-900 mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Dashboard Portal</span>
        </Link>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Perbaikan / Revisi Berkas Usulan
        </h1>
        <p className="text-sm text-slate-500">
          Pengusul: <strong>{session.username}</strong> ({session.wilayah} —{" "}
          {session.namaKetua})
        </p>
      </div>

      <RevisionForm
        proposal={{
          id: proposal.id,
          nomorRegister: proposal.nomorRegister,
          judul: proposal.judul,
          kategori: proposal.kategori,
          lokasi: proposal.lokasi,
          estimasiAnggaran: proposal.estimasiAnggaran,
          deskripsi: proposal.deskripsi,
          fileName: proposal.fileName,
          filePath: proposal.filePath,
          fileMimeType: proposal.fileMimeType,
          fotoName: proposal.fotoName,
          fotoPath: proposal.fotoPath,
          fotoMimeType: proposal.fotoMimeType,
          catatanAdmin: proposal.catatanAdmin,
          attachments: proposal.attachments.map((a) => ({
            id: a.id,
            kind: a.kind,
            fileName: a.fileName,
            filePath: a.filePath,
            fileMimeType: a.fileMimeType,
          })),
        }}
      />
    </div>
  );
}
