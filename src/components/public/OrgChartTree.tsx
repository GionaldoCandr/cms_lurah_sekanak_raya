import React from "react";
import { Laptop, Network, Users } from "lucide-react";
import { KELURAHAN_PROFILE } from "@/lib/constants";

export function OrgChartTree() {
  return (
    <div className="max-w-5xl mx-auto">
      {/* Level 1: Lurah */}
      <div className="flex justify-center">
        <div className="bg-gov-900 text-white rounded-2xl p-5 shadow-lg border-2 border-amber-400 w-full max-w-sm text-center">
          <div className="text-[11px] uppercase tracking-wider text-amber-300 font-bold">
            {KELURAHAN_PROFILE.lurah.jabatan}
          </div>
          <div className="text-lg font-extrabold mt-1">
            {KELURAHAN_PROFILE.lurah.nama}
          </div>
          <div className="text-xs text-slate-300 mt-0.5">
            {KELURAHAN_PROFILE.lurah.nip}
          </div>
        </div>
      </div>

      <div className="org-line-v h-7" />

      {/* Level 2: Sekretaris Kelurahan */}
      <div className="flex justify-center">
        <div className="bg-gov-800 text-white rounded-2xl p-4 shadow-md border border-gov-700 w-full max-w-sm text-center">
          <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">
            {KELURAHAN_PROFILE.sekretaris.jabatan}
          </div>
          <div className="text-base font-bold mt-1">
            {KELURAHAN_PROFILE.sekretaris.nama}
          </div>
          <div className="text-xs text-slate-300 mt-0.5">
            {KELURAHAN_PROFILE.sekretaris.nip}
          </div>
        </div>
      </div>

      <div className="org-line-v h-7" />

      {/* Horizontal Connector Line (Desktop) */}
      <div className="hidden md:block max-w-3xl mx-auto border-t-2 border-slate-300" />

      {/* Level 3: Para Kepala Seksi & Staf */}
      <div className="grid md:grid-cols-3 gap-5">
        {KELURAHAN_PROFILE.kasi.map((kasi) => (
          <div key={kasi.nama} className="flex flex-col items-center">
            <div className="hidden md:block org-line-v h-6" />
            <div
              className={`rounded-2xl p-5 shadow-sm w-full text-center border transition hover:border-gov-700 ${kasi.cardClass}`}
            >
              <span
                className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-bold leading-snug ${kasi.badgeClass}`}
              >
                {kasi.seksi}
              </span>
              <div className="font-bold text-slate-900 text-base mt-3">
                {kasi.nama}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{kasi.nip}</div>

              <div className="mt-4 pt-3 border-t border-slate-200/80 text-left">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Staf Pelaksana Seksi
                </div>
                <ul className="space-y-1">
                  {kasi.staf.map((stafName) => (
                    <li
                      key={stafName}
                      className="text-xs text-slate-700 bg-white/90 px-2.5 py-1.5 rounded-lg border border-slate-200/80 font-medium"
                    >
                      {stafName}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Level 4: Operator & Mitra Wilayah */}
      <div className="mt-8 pt-6 border-t border-dashed border-slate-200 grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-gov-100 text-gov-900 flex items-center justify-center shrink-0">
            <Laptop className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-gov-800">
              Tim Efektif & Operator E-Musrenbang
            </div>
            <div className="text-sm font-semibold text-slate-900">
              Pokja Teknis Seksi PPKM & Sekretariat Kelurahan
            </div>
          </div>
        </div>
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-emerald-800">
              Mitra Pelaksana Wilayah ({KELURAHAN_PROFILE.jumlahRwRt})
            </div>
            <div className="text-sm font-semibold text-slate-900">
              Ketua RT, Ketua RW, LPM, PKK & Karang Taruna
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 text-center">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Network className="w-3.5 h-3.5 text-gov-700" />
          Pembina Wilayah: {KELURAHAN_PROFILE.camat} (Camat Belakang Padang) — Perwako
          Batam No. 36 Tahun 2023
        </span>
      </div>
    </div>
  );
}
