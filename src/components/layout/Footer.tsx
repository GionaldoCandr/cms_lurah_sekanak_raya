import React from "react";
import Link from "next/link";
import { KELURAHAN_PROFILE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="bg-gov-950 text-slate-400 py-10 mt-auto border-t border-gov-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/95 p-1 flex items-center justify-center shrink-0">
            <img
              src="/images/logo-batam.jpeg"
              alt="Logo Kota Batam"
              className="w-full h-full object-contain rounded"
            />
          </div>
          <div>
            <div className="text-white font-bold">
              Kantor Lurah {KELURAHAN_PROFILE.namaInstansi.replace("Kelurahan ", "")}
            </div>
            <div>Sistem Informasi Profil & E-Musrenbang Online</div>
          </div>
        </div>

        <div className="flex items-center gap-5 text-slate-300">
          <Link href="/" className="hover:text-white transition">
            Beranda
          </Link>
          <Link href="/profil" className="hover:text-white transition">
            Profil & Struktur
          </Link>
          <Link href="/login" className="hover:text-white transition">
            Portal Login
          </Link>
        </div>

        <div className="text-center sm:text-right">
          <div>
            {KELURAHAN_PROFILE.kecamatan}, {KELURAHAN_PROFILE.kota}
          </div>
          <div className="text-slate-500 mt-0.5">
            © 2026 Pemerintah {KELURAHAN_PROFILE.namaInstansi}. Hak Cipta Dilindungi.
          </div>
        </div>
      </div>
    </footer>
  );
}
