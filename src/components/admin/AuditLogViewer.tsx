"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, History, Search } from "lucide-react";
import { formatWaktuIndonesia } from "@/lib/format";
import type { PaginationMetaView } from "@/components/portal/ProposalHistoryTable";

export interface AuditLogRow {
  id: string;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
}

interface AuditLogViewerProps {
  initialLogs: AuditLogRow[];
  initialMeta: PaginationMetaView;
}

const ACTION_BADGE_MAP: Record<string, string> = {
  LOGIN_SUCCESS: "bg-emerald-100 text-emerald-800",
  LOGIN_FAILED: "bg-rose-100 text-rose-800",
  LOGOUT: "bg-slate-100 text-slate-700",
  PROPOSAL_CREATED: "bg-gov-100 text-gov-900",
  PROPOSAL_VERIFIED: "bg-emerald-100 text-emerald-800",
  PROPOSAL_REVISED: "bg-amber-100 text-amber-800",
  PROPOSAL_EXPORTED: "bg-indigo-100 text-indigo-800",
  USER_CREATED: "bg-gov-100 text-gov-900",
  USER_UPDATED: "bg-amber-100 text-amber-800",
  PASSWORD_RESET: "bg-rose-100 text-rose-800",
  USER_STATUS_CHANGED: "bg-amber-100 text-amber-800",
  USER_DELETED: "bg-rose-100 text-rose-800",
};

export function AuditLogViewer({
  initialLogs,
  initialMeta,
}: AuditLogViewerProps) {
  const [logs, setLogs] = useState<AuditLogRow[]>(initialLogs);
  const [meta, setMeta] = useState<PaginationMetaView>(initialMeta);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);

  async function fetchLogs(nextPage: number, nextSearch: string, nextAction: string) {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        limit: String(meta.limit || 20),
      });
      if (nextSearch.trim()) params.set("search", nextSearch.trim());
      if (nextAction !== "ALL") params.set("action", nextAction);

      const res = await fetch(`/api/audit-logs?${params.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.items)) {
        setLogs(data.items);
        if (data.meta) setMeta(data.meta);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gov-800 bg-gov-100 px-3 py-1 rounded-lg">
          <History className="w-3.5 h-3.5" />
          Jejak Akuntabilitas (Append-Only)
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-2">
          Audit Log Aktivitas Sistem
        </h1>
        <p className="text-sm text-slate-500">
          Catatan seluruh aktivitas penting (login, pengajuan, verifikasi,
          revisi, export laporan, dan rotasi pengurus RT/RW). Bersifat baca saja.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchLogs(1, search, actionFilter);
            }}
            className="flex gap-2 flex-1 max-w-md"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari username atau ringkasan kejadian..."
                className="w-full min-h-[40px] pl-10 pr-3 py-1.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gov-800/30"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold cursor-pointer"
            >
              Cari
            </button>
          </form>

          <select
            value={actionFilter}
            onChange={(e) => {
              const val = e.target.value;
              setActionFilter(val);
              fetchLogs(1, search, val);
            }}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gov-800/30"
            aria-label="Filter Aksi Audit Log"
          >
            <option value="ALL">Semua Jenis Aktivitas</option>
            <option value="LOGIN_SUCCESS">Login Berhasil</option>
            <option value="LOGIN_FAILED">Login Gagal</option>
            <option value="PROPOSAL_CREATED">Usulan Baru</option>
            <option value="PROPOSAL_VERIFIED">Verifikasi Usulan</option>
            <option value="PROPOSAL_REVISED">Revisi Usulan</option>
            <option value="PROPOSAL_EXPORTED">Export Laporan</option>
            <option value="USER_CREATED">Buat Akun RT/RW</option>
            <option value="USER_UPDATED">Update Pengurus</option>
            <option value="PASSWORD_RESET">Reset Password</option>
            <option value="USER_STATUS_CHANGED">Ubah Status Akun</option>
            <option value="USER_DELETED">Hapus Akun RT/RW</option>
          </select>
        </div>

        <div
          className={`overflow-x-auto border border-slate-200 rounded-xl ${
            loading ? "opacity-60" : ""
          }`}
        >
          <table className="w-full min-w-[780px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4">Aktor</th>
                <th className="py-3 px-4">Aksi</th>
                <th className="py-3 px-4">Ringkasan Kejadian</th>
                <th className="py-3 px-4">Alamat IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-slate-500 text-sm"
                  >
                    Belum ada catatan aktivitas yang sesuai.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-medium">
                      {formatWaktuIndonesia(log.createdAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-bold text-slate-900">
                        {log.actorName}
                      </span>
                      <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          ACTION_BADGE_MAP[log.action] ||
                          "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 leading-relaxed max-w-md">
                      {log.summary}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap font-mono text-[11px] text-slate-500">
                      {log.ipAddress || "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
          <span>
            Menampilkan <strong>{logs.length}</strong> dari{" "}
            <strong>{meta.totalItems}</strong> log (Halaman{" "}
            <strong>{meta.page}</strong> / {meta.totalPages})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage || loading}
              onClick={() => fetchLogs(meta.page - 1, search, actionFilter)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-semibold"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage || loading}
              onClick={() => fetchLogs(meta.page + 1, search, actionFilter)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-semibold"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
