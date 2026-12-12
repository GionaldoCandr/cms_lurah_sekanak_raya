import React from "react";
import Link from "next/link";
import { Building2, Compass, FilePlus2, MapPin, Network, Users } from "lucide-react";
import { KELURAHAN_PROFILE } from "@/lib/constants";
import { OrgChartTree } from "@/components/public/OrgChartTree";
import { VisiMisiCard } from "@/components/public/VisiMisiCard";

export default function ProfilKelurahanPage() {
  return (
    <div>
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-gov-950 via-gov-900 to-gov-800 text-white py-12 sm:py-16 border-b border-gov-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-amber-300 text-xs font-semibold">
              <Building2 className="w-3.5 h-3.5" />
              Company Profile Instansi Pemerintah
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Profil Resmi {KELURAHAN_PROFILE.namaInstansi}
            </h1>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              {KELURAHAN_PROFILE.kecamatan}, {KELURAHAN_PROFILE.kota},{" "}
              {KELURAHAN_PROFILE.provinsi}. Wilayah penyangga kepulauan (hinterland)
              yang berkomitmen mewujudkan pelayanan publik berbasis digital dan
              perencanaan pembangunan partisipatif.
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 flex items-center gap-4 shrink-0">
            <div className="w-16 h-16 rounded-xl bg-white p-1.5 shrink-0">
              <img
                src="/images/logo-batam.jpeg"
                alt="Logo Kota Batam"
                className="w-full h-full object-contain rounded"
              />
            </div>
            <div className="text-xs space-y-1">
              <div className="font-bold text-amber-300 uppercase tracking-wider">
                Pemerintah Kota Batam
              </div>
              <div className="font-bold text-white text-sm">
                {KELURAHAN_PROFILE.namaInstansi}
              </div>
              <div className="text-slate-300">{KELURAHAN_PROFILE.kecamatan}</div>
            </div>
          </div>
        </div>
      </section>

      {/* Identitas & Demografi Wilayah */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="grid md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2">
            <div className="w-10 h-10 rounded-xl bg-gov-100 text-gov-900 flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-1">
              Luas Wilayah Kerja
            </div>
            <div className="text-lg font-extrabold text-slate-900">
              {KELURAHAN_PROFILE.luasDaratan}
            </div>
            <p className="text-xs text-slate-500">
              Mencakup kawasan daratan pulau utama dan gugus pulau penyangga di
              Kecamatan Belakang Padang.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-1">
              Kependudukan & Kelembagaan
            </div>
            <div className="text-lg font-extrabold text-slate-900">
              {KELURAHAN_PROFILE.jumlahPenduduk}
            </div>
            <p className="text-xs text-slate-500">
              Tersebar pada {KELURAHAN_PROFILE.jumlahRwRt} dengan peran aktif LPM, PKK,
              dan Karang Taruna.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-1">
              Batas Wilayah Administratif
            </div>
            <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
              {KELURAHAN_PROFILE.batasWilayah.map((item) => (
                <li key={item.arah} className="flex justify-between gap-2">
                  <span className="font-semibold text-slate-500">{item.arah}:</span>
                  <span className="font-medium text-right text-slate-800">
                    {item.wilayah}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Visi Misi & Tugas Pokok */}
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7">
            <VisiMisiCard />
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gov-800 bg-gov-100 px-3 py-1 rounded-lg">
              Tugas & Fungsi Pokok
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Mandat Perwali Batam No. 36 Tahun 2023 & Perwako No. 5 Tahun 2025
            </h2>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed list-disc pl-5">
              <li>
                Menyelenggarakan urusan pemerintahan, pemberdayaan masyarakat, dan
                pelayanan publik tingkat kelurahan.
              </li>
              <li>
                Mengelola ketentraman, ketertiban umum, serta pemeliharaan sarana dan
                prasarana fasilitas umum warga.
              </li>
              <li>
                Menghimpun dan memverifikasi usulan prioritas Musrenbang RKPD tingkat
                kelurahan secara partisipatif bersama LPM dan pengurus RT/RW.
              </li>
              <li>
                Mengembangkan tata kelola sistem informasi digital kelurahan untuk
                mendukung layanan pemerintahan berbasis elektronik (SPBE).
              </li>
            </ul>

            <div className="pt-3 border-t border-slate-100">
              <Link
                href="/login"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Masuk Portal E-Musrenbang</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Bagan Struktur Organisasi */}
      <section
        id="struktur"
        className="py-16 bg-white border-t border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gov-800 bg-gov-100 px-3 py-1 rounded-lg">
              <Network className="w-3.5 h-3.5" />
              Tata Kelola Pemerintahan
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
              Struktur Organisasi Pemerintah Kelurahan Sekanak Raya
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Susunan pejabat struktural dan staf pelaksana pelayanan administrasi
              serta verifikasi E-Musrenbang Kelurahan Sekanak Raya.
            </p>
          </div>

          <OrgChartTree />
        </div>
      </section>
    </div>
  );
}
