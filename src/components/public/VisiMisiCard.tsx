import React from "react";
import { Target } from "lucide-react";

const MISI_LIST = [
  {
    no: "01",
    text: "Meningkatkan kualitas pelayanan administrasi pemerintahan kelurahan berbasis teknologi digital yang cepat, mudah, dan terpadu.",
  },
  {
    no: "02",
    text: "Memperkuat partisipasi inklusif RT, RW, LPM, serta masyarakat wilayah kepulauan dalam penyampaian aspirasi dan usulan Musrenbang.",
  },
  {
    no: "03",
    text: "Mewujudkan pemerataan pembangunan infrastruktur lingkungan, drainase, penerangan jalan, dan sarana prasarana publik yang tepat sasaran.",
  },
  {
    no: "04",
    text: "Menyelaraskan tata kelola perencanaan pembangunan Kelurahan Sekanak Raya dengan RKPD Kecamatan Belakang Padang dan Pemerintah Kota Batam.",
  },
];

export function VisiMisiCard() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
          <Target className="w-3.5 h-3.5" />
          Visi & Misi Kelurahan
        </span>
        <div className="mt-4 bg-gradient-to-r from-gov-900 to-gov-800 text-white rounded-xl p-5 shadow-sm space-y-2">
          <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
            Visi Kelurahan Sekanak Raya
          </div>
          <p className="text-base sm:text-lg font-bold leading-snug">
            &ldquo;Terwujudnya Kelurahan Sekanak Raya yang Tertib Administrasi,
            Transparan dalam Pelayanan Publik, serta Maju dalam Infrastruktur Wilayah
            Kepulauan yang Partisipatif.&rdquo;
          </p>
          <p className="text-xs text-slate-300 pt-1 border-t border-white/15">
            Mendukung Visi Kecamatan Belakang Padang: &ldquo;Terwujudnya Kecamatan
            Belakang Padang Maju Berbudaya Berlandaskan Iman dan Taqwa.&rdquo;
          </p>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 mb-3">
          Misi Strategis Pelayanan
        </h3>
        <div className="grid sm:grid-cols-2 gap-3.5">
          {MISI_LIST.map((item) => (
            <div
              key={item.no}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-3"
            >
              <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                {item.no}
              </span>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
