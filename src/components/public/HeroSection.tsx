import React from "react";
import Link from "next/link";
import { Building2, FilePlus2, Sparkles } from "lucide-react";
import type { PublicStatsSummary } from "@/services/proposal.service";
import { StatsOverview } from "./StatsOverview";

interface HeroSectionProps {
  stats: PublicStatsSummary;
  isLoggedIn: boolean;
  dashboardHref: string;
}

export function HeroSection({
  stats,
  isLoggedIn,
  dashboardHref,
}: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-gov-950 via-gov-900 to-gov-800 text-white py-14 sm:py-20">
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs sm:text-sm font-medium">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                Inovasi Digitalisasi E-Musrenbang Kelurahan Sekanak Raya 2026
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight">
              Ajukan & Register Usulan Pembangunan Wilayah{" "}
              <span className="text-emerald-400">Secara Online.</span>
            </h1>

            <p className="text-slate-200 text-base sm:text-lg leading-relaxed max-w-2xl">
              Sistem informasi terpadu Kantor Lurah Sekanak Raya, Kecamatan
              Belakang Padang, Kota Batam untuk mempermudah Ketua RT, RW, dan
              perwakilan masyarakat kepulauan menyampaikan berkas usulan
              Musrenbang secara cepat, transparan, dan teregister otomatis.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 pt-2">
              <Link
                href={isLoggedIn ? dashboardHref : "/login"}
                className="inline-flex items-center justify-center gap-2.5 min-h-[44px] w-full sm:w-auto px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm sm:text-base shadow-lg shadow-emerald-950/40 transition"
              >
                <FilePlus2 className="w-5 h-5 shrink-0" />
                <span>
                  {isLoggedIn
                    ? "Buka Portal E-Musrenbang"
                    : "Kirim Usulan Musrenbang (RT/RW)"}
                </span>
              </Link>
              <Link
                href="/profil"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm sm:text-base transition"
              >
                <Building2 className="w-5 h-5 shrink-0" />
                <span>Profil &amp; Struktur Kelurahan</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <StatsOverview stats={stats} />
          </div>
        </div>
      </div>
    </section>
  );
}
