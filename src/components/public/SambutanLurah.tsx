import React from "react";
import { Quote } from "lucide-react";
import { KELURAHAN_PROFILE } from "@/lib/constants";

export function SambutanLurah() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col justify-between">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gov-800 bg-gov-100 px-3 py-1 rounded-lg">
          <Quote className="w-3.5 h-3.5" />
          Sambutan Kepala Kelurahan
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-4 leading-snug">
          Transparansi & Penguatan Partisipasi Warga Kepulauan dalam Pembangunan
        </h2>
        <p className="text-slate-600 text-sm leading-relaxed mt-4">
          &ldquo;Assalamu&rsquo;alaikum Warahmatullahi Wabarakatuh. Hadirnya portal resmi dan
          layanan E-Musrenbang Kelurahan Sekanak Raya merupakan wujud nyata komitmen
          pemerintah kelurahan dalam memangkas hambatan geografis wilayah kepulauan
          serta menyederhanakan birokrasi pengajuan usulan pembangunan dari tingkat RT
          dan RW.&rdquo;
        </p>
        <p className="text-slate-600 text-sm leading-relaxed mt-3">
          &ldquo;Kini para Ketua RT, Ketua RW, dan perwakilan masyarakat dapat mengirimkan
          proposal serta dokumentasi kondisi lapangan secara daring, dan seluruh seksi
          kelurahan bersama LPM dapat memverifikasi setiap usulan secara real-time,
          akuntabel, dan terdokumentasi rapi.&rdquo;
        </p>
      </div>

      <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gov-900 text-amber-400 font-bold flex items-center justify-center text-base shrink-0">
            MR
          </div>
          <div>
            <div className="font-bold text-slate-900">
              Bpk. {KELURAHAN_PROFILE.lurah.nama}
            </div>
            <div className="text-xs text-slate-500">
              {KELURAHAN_PROFILE.lurah.jabatan} • {KELURAHAN_PROFILE.lurah.nip}
            </div>
          </div>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-4 py-2.5 text-xs text-slate-700">
          <span className="font-bold text-emerald-800">Pengelola & Penggagas E-Musrenbang:</span>{" "}
          Bpk. Zawawi, S.IP (Kasi PPKM Kelurahan Sekanak Raya)
        </div>
      </div>
    </div>
  );
}
