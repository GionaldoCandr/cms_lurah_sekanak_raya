import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Workflow } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { getPublicProposalStats } from "@/services/proposal.service";
import { HeroSection } from "@/components/public/HeroSection";
import { SambutanLurah } from "@/components/public/SambutanLurah";
import { VisiMisiCard } from "@/components/public/VisiMisiCard";

export const dynamic = "force-dynamic";

const ALUR_STEPS = [
  {
    step: "1",
    accent: "bg-gov-900 text-amber-400",
    title: "Login Akun RT / RW",
    desc: "Masuk menggunakan username wilayah masing-masing (contoh: RT.01) dan kata sandi resmi yang diberikan Kantor Lurah Sekanak Raya.",
  },
  {
    step: "2",
    accent: "bg-gov-900 text-amber-400",
    title: "Isi Form & Foto Lokasi",
    desc: "Lengkapi permasalahan/usulan, alamat, volume/satuan, dimensi pekerjaan, serta unggah Foto Lokasi Usulan langsung dari HP atau komputer.",
  },
  {
    step: "3",
    accent: "bg-gov-900 text-amber-400",
    title: "Nomor Register Otomatis",
    desc: "Sistem otomatis menerbitkan bukti Nomor Register (contoh: REG-2026-001) dan meneruskannya langsung ke dashboard Admin Kelurahan.",
  },
  {
    step: "4",
    accent: "bg-emerald-600 text-white",
    title: "Verifikasi & Rekapitulasi",
    desc: "Pihak Kelurahan memverifikasi kelengkapan data & foto lokasi untuk dibahas dan diekspor pada rapat Musrenbang Kelurahan.",
  },
];

export default async function HomePage() {
  const [stats, session] = await Promise.all([
    getPublicProposalStats(),
    getCurrentSession(),
  ]);

  const dashboardHref = session?.role === "ADMIN" ? "/admin" : "/portal";

  return (
    <div>
      <HeroSection
        stats={stats}
        isLoggedIn={Boolean(session)}
        dashboardHref={dashboardHref}
      />

      {/* Sambutan Lurah & Visi Misi */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex">
            <SambutanLurah />
          </div>
          <div className="lg:col-span-7 flex">
            <VisiMisiCard />
          </div>
        </div>

        <div className="mt-8 bg-gov-50 border border-gov-100 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-gov-900 text-sm sm:text-base">
                Kenali Tata Kelola & Perangkat Pemerintahan Kelurahan Sekanak Raya
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Lihat profil lengkap wilayah kepulauan, batas administratif, serta
                bagan struktur organisasi resmi Kelurahan Sekanak Raya.
              </p>
            </div>
          </div>
          <Link
            href="/profil"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs sm:text-sm font-semibold shrink-0 transition"
          >
            <span>Buka Halaman Profil</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Alur Pengajuan Musrenbang Online */}
      <section
        id="alur-musrenbang"
        className="py-16 bg-white border-t border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
              <Workflow className="w-3.5 h-3.5" />
              Panduan Digital RT / RW
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
              4 Langkah Pengajuan Aspirasi Musrenbang
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Dirancang khusus untuk memudahkan pengurus RT/RW di wilayah
              kepulauan Belakang Padang menyampaikan usulan langsung ke Kelurahan
              tanpa harus antre berkas fisik berulang kali:
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ALUR_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-slate-50/70 rounded-2xl p-6 border border-slate-200 shadow-sm hover:border-gov-700/40 transition"
              >
                <div
                  className={`w-11 h-11 rounded-xl font-extrabold flex items-center justify-center text-base mb-4 ${item.accent}`}
                >
                  {item.step}
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
