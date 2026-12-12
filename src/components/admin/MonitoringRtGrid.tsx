"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, ExternalLink, Phone } from "lucide-react";
import { formatShortRupiah } from "@/lib/format";

export interface RtParticipationItem {
  id: string;
  username: string;
  wilayah: string;
  namaKetua: string;
  noHp: string | null;
  isActive: boolean;
  hasSubmitted: boolean;
  proposalCount: number;
  acceptedCount: number;
  totalBudget: number;
}

interface MonitoringRtGridProps {
  items: RtParticipationItem[];
}

export function MonitoringRtGrid({ items }: MonitoringRtGridProps) {
  const [filter, setFilter] = useState<"ALL" | "SUBMITTED" | "PENDING">("ALL");

  const filtered = items.filter((item) => {
    if (filter === "SUBMITTED") return item.hasSubmitted;
    if (filter === "PENDING") return !item.hasSubmitted;
    return true;
  });

  const submittedCount = items.filter((i) => i.hasSubmitted).length;
  const pendingCount = items.length - submittedCount;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("ALL")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === "ALL"
                ? "bg-gov-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Semua ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("SUBMITTED")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === "SUBMITTED"
                ? "bg-emerald-600 text-white"
                : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
            }`}
          >
            Sudah Kirim ({submittedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter("PENDING")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === "PENDING"
                ? "bg-slate-700 text-white"
                : "bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200"
            }`}
          >
            Belum Kirim ({pendingCount})
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((acc) => (
          <div
            key={acc.id}
            className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 transition ${
              acc.hasSubmitted
                ? "bg-emerald-50/40 border-emerald-200"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-md font-mono text-xs font-extrabold ${
                      acc.hasSubmitted
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-600 text-white"
                    }`}
                  >
                    {acc.username}
                  </span>
                  {!acc.isActive && (
                    <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[10px] font-bold">
                      Nonaktif
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-slate-900 text-base mt-2">
                  {acc.wilayah}
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  Ketua: <span className="font-semibold">{acc.namaKetua}</span>
                </p>
                {acc.noHp && (
                  <p className="text-[11px] text-slate-500 mt-1 inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>{acc.noHp}</span>
                  </p>
                )}
              </div>

              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  acc.hasSubmitted
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {acc.hasSubmitted ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </div>
            </div>

            <div
              className={`pt-3 border-t flex items-center justify-between gap-2 text-xs ${
                acc.hasSubmitted
                  ? "border-emerald-200/70"
                  : "border-slate-200"
              }`}
            >
              {acc.hasSubmitted ? (
                <>
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      Sudah Kirim ({acc.proposalCount} Berkas)
                    </span>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Diterima: {acc.acceptedCount} • Est.{" "}
                      {formatShortRupiah(acc.totalBudget)}
                    </div>
                  </div>
                  <Link
                    href={`/admin/usulan?wilayah=${encodeURIComponent(acc.username)}`}
                    className="inline-flex items-center gap-1 text-gov-800 hover:text-gov-950 font-semibold shrink-0"
                  >
                    <span>Lihat</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 border border-slate-300 font-bold text-[11px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                    Belum Mengirim Berkas
                  </span>
                  <Link
                    href="/admin/akun-rt"
                    className="text-slate-600 hover:text-gov-900 font-semibold underline"
                  >
                    Kelola Akun
                  </Link>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
