import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Files,
  Info,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { formatRupiah, formatShortRupiah, formatTanggalIndonesia } from "@/lib/format";
import { getAdminMonitoringOverview } from "@/services/proposal.service";
import { ExportButton } from "@/components/admin/ExportButton";
import { MonitoringRtGrid } from "@/components/admin/MonitoringRtGrid";
import { StatusBadge } from "@/components/portal/StatusBadge";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "ADMIN") redirect("/portal");

  const { stats, rtParticipation, recentProposals } =
    await getAdminMonitoringOverview();

  return (
    <div className="space-y-8 fade-in">
      {/* Admin Header */}
      <div className="flex flex-col items-start md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gov-800 bg-gov-100 px-3 py-1 rounded-lg">
            <ShieldCheck className="w-3.5 h-3.5" />
            Panel Kontrol Kelurahan Sekanak Raya
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            Dashboard Monitoring E-Musrenbang
          </h1>
          <p className="text-sm text-slate-500">
            Pantau partisipasi RT/RW secara real-time, verifikasi usulan masuk,
            dan rekapitulasi anggaran pembangunan wilayah.
          </p>
        </div>

        <ExportButton />
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Berkas Masuk
            </span>
            <div className="w-9 h-9 rounded-xl bg-gov-100 text-gov-900 flex items-center justify-center">
              <Files className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
            {stats.totalProposals}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {stats.menungguCount} menunggu • {stats.revisiCount} perlu revisi
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Usulan Ter-Register
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-3">
            {stats.diterimaCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Diterima & siap forum Musrenbang
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gov-800">
              Partisipasi RT/RW
            </span>
            <div className="w-9 h-9 rounded-xl bg-gov-100 text-gov-800 flex items-center justify-center">
              <ClipboardCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-gov-900 mt-3">
            {stats.submittedRtCount} / {stats.totalRtCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {stats.pendingRtCount} wilayah belum mengirim berkas
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Total Estimasi Anggaran
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-3">
            {formatShortRupiah(stats.totalBudget)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Akumulasi seluruh usulan masuk
          </div>
        </div>
      </div>

      {/* Panel Monitoring Partisipasi RT/RW */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Monitoring Partisipasi Wilayah RT / RW
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Indikator hijau menandakan wilayah sudah menyetorkan berkas usulan;
              indikator abu-abu menandakan belum ada usulan masuk.
            </p>
          </div>
          <Link
            href="/admin/akun-rt"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gov-800 hover:text-gov-950"
          >
            <span>Kelola Akun RT/RW</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="bg-gov-50 border border-gov-100 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-gov-900">
          <Info className="w-4 h-4 text-gov-800 shrink-0 mt-0.5" />
          <span>
            Panel ini memudahkan Lurah, Sekretaris Kelurahan, dan Kasi PPKM
            memantau kepatuhan penyampaian usulan Musrenbang dari seluruh RT/RW
            di wilayah Kelurahan Sekanak Raya.
          </span>
        </div>

        <MonitoringRtGrid items={rtParticipation} />
      </div>

      {/* Berkas Terbaru Masuk */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Usulan Terbaru Masuk
            </h2>
            <p className="text-xs text-slate-500">
              Ringkasan berkas terkini yang dikirimkan oleh RT/RW
            </p>
          </div>
          <Link
            href="/admin/usulan"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold transition"
          >
            <span>Buka Manajemen Usulan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {recentProposals.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada usulan Musrenbang yang masuk.
            </div>
          ) : (
            recentProposals.map((item) => (
              <div
                key={item.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-gov-100 text-gov-900 font-mono text-xs font-bold">
                      {item.nomorRegister}
                    </span>
                    <span className="text-xs font-bold text-slate-700">
                      {item.user.username}
                    </span>
                    <span className="text-xs text-slate-400">
                      • {formatTanggalIndonesia(item.createdAt)}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="font-bold text-slate-900 text-sm">
                    {item.judul}
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.kategori} •{" "}
                    <span className="font-semibold text-emerald-700">
                      {formatRupiah(item.estimasiAnggaran)}
                    </span>
                  </div>
                </div>
                <Link
                  href={`/admin/usulan?wilayah=${encodeURIComponent(item.user.username)}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-white text-slate-700 text-xs font-semibold shrink-0 w-fit"
                >
                  <span>Periksa</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
