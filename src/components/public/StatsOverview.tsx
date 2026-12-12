import React from "react";
import { BarChart3, Info } from "lucide-react";
import type { PublicStatsSummary } from "@/services/proposal.service";
import { formatShortRupiah } from "@/lib/format";

interface StatsOverviewProps {
  stats: PublicStatsSummary;
}

export function StatsOverview({ stats }: StatsOverviewProps) {
  return (
    <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 sm:p-7 shadow-2xl space-y-5">
      <div className="flex items-center justify-between border-b border-white/15 pb-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
            Statistik Real-Time Database
          </p>
          <h3 className="text-lg font-bold text-white mt-0.5">
            Rekap Usulan Musrenbang 2026
          </h3>
        </div>
        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
          <BarChart3 className="w-5 h-5" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="bg-gov-950/60 rounded-xl p-3.5 border border-white/10">
          <div className="text-2xl sm:text-3xl font-extrabold text-white">
            {stats.totalWilayah}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-300 mt-1">
            Akun RT/RW
          </div>
        </div>
        <div className="bg-gov-950/60 rounded-xl p-3.5 border border-white/10">
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-400">
            {stats.totalUsulan}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-300 mt-1">
            Berkas Masuk
          </div>
        </div>
        <div className="bg-gov-950/60 rounded-xl p-3.5 border border-white/10">
          <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400">
            {stats.terverifikasi}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-300 mt-1">
            Teregister
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="bg-gov-950/50 rounded-xl px-3.5 py-2.5 border border-white/10 flex items-center justify-between">
          <span className="text-slate-300">Menunggu Verifikasi</span>
          <span className="font-bold text-amber-300">{stats.menunggu} Berkas</span>
        </div>
        <div className="bg-gov-950/50 rounded-xl px-3.5 py-2.5 border border-white/10 flex items-center justify-between">
          <span className="text-slate-300">Total Estimasi</span>
          <span className="font-bold text-emerald-300">
            {formatShortRupiah(stats.totalAnggaran)}
          </span>
        </div>
      </div>

      <div className="bg-gov-950/50 rounded-xl p-4 border border-white/10 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-200 leading-relaxed">
          Bagi Ketua RT/RW wilayah Kelurahan Sekanak Raya yang baru menjabat atau
          memerlukan pembaruan kata sandi, silakan hubungi Staf Operator Kantor
          Lurah untuk reset akses akun wilayah.
        </p>
      </div>
    </div>
  );
}
