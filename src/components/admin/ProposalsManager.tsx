"use client";

import React, { useMemo, useState } from "react";
import { Eye, FileDown, Search, ShieldCheck } from "lucide-react";
import {
  formatRupiah,
  formatTanggalIndonesia,
  getProposalFileHref,
} from "@/lib/format";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { ExportButton } from "./ExportButton";
import {
  VerificationModal,
  type AdminProposalItem,
} from "./VerificationModal";

interface ProposalsManagerProps {
  initialProposals: AdminProposalItem[];
  wilayahOptions: Array<{ username: string; wilayah: string }>;
  initialWilayahFilter?: string;
}

export function ProposalsManager({
  initialProposals,
  wilayahOptions,
  initialWilayahFilter = "ALL",
}: ProposalsManagerProps) {
  const [proposals, setProposals] =
    useState<AdminProposalItem[]>(initialProposals);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [wilayahFilter, setWilayahFilter] = useState(initialWilayahFilter);
  const [selectedProposal, setSelectedProposal] =
    useState<AdminProposalItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return proposals.filter((item) => {
      const matchQuery =
        !q ||
        item.nomorRegister.toLowerCase().includes(q) ||
        item.judul.toLowerCase().includes(q) ||
        item.lokasi.toLowerCase().includes(q) ||
        item.kategori.toLowerCase().includes(q) ||
        item.user.username.toLowerCase().includes(q) ||
        item.user.wilayah.toLowerCase().includes(q) ||
        item.user.namaKetua.toLowerCase().includes(q);

      const matchStatus =
        statusFilter === "ALL" || item.status === statusFilter;
      const matchWilayah =
        wilayahFilter === "ALL" || item.user.username === wilayahFilter;

      return matchQuery && matchStatus && matchWilayah;
    });
  }, [proposals, search, statusFilter, wilayahFilter]);

  function handleUpdated(updated: AdminProposalItem) {
    setProposals((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-col items-start md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gov-800 bg-gov-100 px-3 py-1 rounded-lg">
            <ShieldCheck className="w-3.5 h-3.5" />
            Manajemen &amp; Verifikasi Berkas
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-2">
            Daftar Usulan Musrenbang Masuk
          </h1>
          <p className="text-sm text-slate-500">
            Periksa lampiran proposal dari pengurus RT/RW, tetapkan status
            verifikasi, dan ekspor laporan rapat Musrenbang.
          </p>
        </div>

        <ExportButton
          search={search}
          status={statusFilter}
          wilayah={wilayahFilter}
        />
      </div>

      {/* Filters & Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. register, RT/RW, ketua, atau judul usulan..."
              className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gov-800/30 focus:border-gov-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gov-800/30"
              aria-label="Filter Status"
            >
              <option value="ALL">Semua Status</option>
              <option value="MENUNGGU_VERIFIKASI">Menunggu Verifikasi</option>
              <option value="DITERIMA">Diterima / Teregister</option>
              <option value="PERLU_REVISI">Perlu Revisi</option>
            </select>

            <select
              value={wilayahFilter}
              onChange={(e) => setWilayahFilter(e.target.value)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gov-800/30"
              aria-label="Filter Wilayah"
            >
              <option value="ALL">Semua Wilayah RT/RW</option>
              {wilayahOptions.map((opt) => (
                <option key={opt.username} value={opt.username}>
                  {opt.username} ({opt.wilayah})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full min-w-[820px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3.5 px-4">No. Register</th>
                <th className="py-3.5 px-4">Pengusul (RT/RW)</th>
                <th className="py-3.5 px-4">Rencana Pembangunan</th>
                <th className="py-3.5 px-4">Lampiran Berkas</th>
                <th className="py-3.5 px-4">Status Register</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-slate-500 text-sm"
                  >
                    Tidak ada berkas usulan yang sesuai dengan pencarian atau
                    filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 transition"
                  >
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-lg bg-gov-100 text-gov-900 font-mono text-xs font-bold block w-fit">
                        {item.nomorRegister}
                      </span>
                      <span className="text-[11px] text-slate-400 mt-1 block">
                        {formatTanggalIndonesia(item.createdAt)}
                      </span>
                      {item.revisedAt && item.status === "MENUNGGU_VERIFIKASI" && (
                        <span className="mt-1 inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          Revisi Masuk
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="font-bold text-slate-900">
                        {item.user.username}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.user.wilayah}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.user.namaKetua}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-sm">
                      <div className="font-bold text-slate-900 leading-snug">
                        {item.judul}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.kategori} •{" "}
                        <strong className="text-emerald-700">
                          {formatRupiah(item.estimasiAnggaran)}
                        </strong>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        Lokasi: {item.lokasi}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top space-y-1">
                      <a
                        href={getProposalFileHref(item.filePath, "download")}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-gov-100 text-gov-900 text-xs font-semibold transition"
                        title={`Unduh ${item.fileName}`}
                      >
                        <FileDown className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate max-w-[145px]">
                          {item.fileName}
                        </span>
                      </a>
                      {item.attachments.length > 1 && (
                        <div className="text-[11px] text-slate-500 font-medium">
                          +{item.attachments.length - 1} foto/lampiran lain
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <StatusBadge status={item.status} />
                      {item.catatanAdmin && (
                        <p className="text-[11px] text-slate-500 mt-1.5 max-w-[190px] line-clamp-2">
                          Catatan: {item.catatanAdmin}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedProposal(item)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-amber-400" />
                        <span>Verifikasi</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="text-xs text-slate-500 flex items-center justify-between">
          <span>
            Menampilkan <strong>{filtered.length}</strong> dari{" "}
            <strong>{proposals.length}</strong> total usulan
          </span>
        </div>
      </div>

      <VerificationModal
        proposal={selectedProposal}
        onClose={() => setSelectedProposal(null)}
        onUpdated={handleUpdated}
      />
    </div>
  );
}
