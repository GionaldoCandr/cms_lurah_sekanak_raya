import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FilePlus2,
  Files,
  FolderCheck,
  MapPin,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { formatShortRupiah } from "@/lib/format";
import { getProposalsForUser } from "@/services/proposal.service";
import { ProposalHistoryTable } from "@/components/portal/ProposalHistoryTable";

export const dynamic = "force-dynamic";

export default async function PortalDashboardPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "RT_RW") redirect("/admin");

  const { proposals, summary } = await getProposalsForUser(session.userId);

  const serialized = proposals.map((p) => ({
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
    updatedAt: p.updatedAt.toISOString(),
    user: {
      username: p.user.username,
      wilayah: p.user.wilayah,
      namaKetua: p.user.namaKetua,
    },
    attachments: p.attachments.map((att) => ({
      id: att.id,
      kind: att.kind,
      fileName: att.fileName,
      filePath: att.filePath,
      fileMimeType: att.fileMimeType,
    })),
  }));

  return (
    <div className="space-y-6 sm:space-y-7 fade-in">
      {/* Banner Identitas RT/RW (Responsif Mobile-First) */}
      <div className="bg-gradient-to-r from-gov-900 to-gov-800 rounded-2xl p-5 sm:p-7 text-white shadow-md flex flex-col items-start gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
            <MapPin className="w-6 h-6 sm:w-7 sm:h-7 text-amber-400" />
          </div>
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <span>Portal Pengusul Wilayah</span>
              <span>•</span>
              <span>{session.username}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">
              Wilayah {session.wilayah}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-0.5">
              Ketua Pengurus: {session.namaKetua}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
          <div className="bg-gov-950/60 border border-white/15 rounded-xl px-4 py-2.5 w-full sm:w-auto text-left sm:text-right">
            <div className="text-[11px] text-slate-300">
              Total Estimasi Wilayah
            </div>
            <div className="text-lg font-extrabold text-amber-400">
              {formatShortRupiah(summary.totalAnggaran)}
            </div>
          </div>
          <Link
            href="/portal/ajukan"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-md transition"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Ajukan Usulan Baru</span>
          </Link>
        </div>
      </div>

      {/* Ringkasan Status Usulan Wilayah (Responsif: 1 col HP, 2 col Tablet, 4 col Laptop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Terkirim
            </span>
            <div className="w-9 h-9 rounded-xl bg-gov-100 text-gov-900 flex items-center justify-center">
              <Files className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
            {summary.total}
          </div>
          <div className="text-xs text-slate-500 mt-1">Berkas wilayah Anda</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Diterima / Register
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-3">
            {summary.diterima}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Siap dibahas Musrenbang
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Menunggu Verifikasi
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-3">
            {summary.menunggu}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Dalam antrean pemeriksaan
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
              Perlu Revisi
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-600 mt-3">
            {summary.revisi}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Periksa catatan kelurahan
          </div>
        </div>
      </div>

      {/* Tabel Riwayat Berkas Terkirim */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gov-900 text-amber-400 flex items-center justify-center shrink-0">
              <FolderCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Riwayat &amp; Status Berkas Terkirim
              </h3>
              <p className="text-xs text-slate-500">
                Pantau nomor register, perbaiki usulan revisi, atau lihat bukti
                register resmi yang telah disahkan
              </p>
            </div>
          </div>
        </div>

        <ProposalHistoryTable
          proposals={serialized}
          username={session.username}
        />
      </div>
    </div>
  );
}
