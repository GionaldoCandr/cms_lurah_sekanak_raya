"use client";

import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  formatTanggalIndonesia,
  getOptimizedPhotoUrl,
} from "@/lib/format";
import type { PaginationMetaView } from "@/components/portal/ProposalHistoryTable";
import { StatusBadge } from "@/components/portal/StatusBadge";
import { ExportButton } from "./ExportButton";
import {
  VerificationModal,
  type AdminProposalItem,
} from "./VerificationModal";

interface ProposalsManagerProps {
  initialProposals: AdminProposalItem[];
  initialMeta: PaginationMetaView;
  wilayahOptions: Array<{ username: string; wilayah: string }>;
  availableYears: number[];
  initialYear: string;
  initialWilayahFilter?: string;
}

export function ProposalsManager({
  initialProposals,
  initialMeta,
  wilayahOptions,
  availableYears,
  initialYear,
  initialWilayahFilter = "ALL",
}: ProposalsManagerProps) {
  const [proposals, setProposals] =
    useState<AdminProposalItem[]>(initialProposals);
  const [meta, setMeta] = useState<PaginationMetaView>(initialMeta);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [wilayahFilter, setWilayahFilter] = useState(initialWilayahFilter);
  const [yearFilter, setYearFilter] = useState(initialYear);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedProposal, setSelectedProposal] =
    useState<AdminProposalItem | null>(null);

  async function fetchProposals(overrides?: {
    page?: number;
    search?: string;
    status?: string;
    wilayah?: string;
    tahun?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const nextPage = overrides?.page ?? 1;
    const nextSearch = overrides?.search ?? search;
    const nextStatus = overrides?.status ?? statusFilter;
    const nextWilayah = overrides?.wilayah ?? wilayahFilter;
    const nextYear = overrides?.tahun ?? yearFilter;
    const nextDateFrom = overrides?.dateFrom ?? dateFrom;
    const nextDateTo = overrides?.dateTo ?? dateTo;

    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        limit: String(meta.limit || 15),
        tahun: nextYear,
      });
      if (nextSearch.trim()) params.set("search", nextSearch.trim());
      if (nextStatus !== "ALL") params.set("status", nextStatus);
      if (nextWilayah !== "ALL") params.set("wilayah", nextWilayah);
      if (nextDateFrom) params.set("dateFrom", nextDateFrom);
      if (nextDateTo) params.set("dateTo", nextDateTo);

      const res = await fetch(`/api/proposals?${params.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.proposals)) {
        setProposals(data.proposals);
        if (data.meta) setMeta(data.meta);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    fetchProposals({ page: 1 });
  }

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
            Manajemen &amp; Verifikasi Usulan
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-2">
            Daftar Usulan Musrenbang Masuk
          </h1>
          <p className="text-sm text-slate-500">
            Periksa rincian volume, dimensi, dan Foto Lokasi dari pengurus RT/RW,
            tetapkan status verifikasi, dan ekspor laporan rapat Musrenbang.
          </p>
        </div>

        <ExportButton
          search={search}
          wilayah={wilayahFilter}
          tahun={yearFilter}
          dateFrom={dateFrom}
          dateTo={dateTo}
        />
      </div>

      {/* Filters & Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2 flex-1 lg:max-w-lg"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. register, RT/RW, alamat, atau usulan..."
                className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gov-800/30 focus:border-gov-800"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold cursor-pointer transition"
            >
              Cari
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex items-center gap-2.5">
            <select
              value={yearFilter}
              onChange={(e) => {
                const nextYear = e.target.value;
                setYearFilter(nextYear);
                fetchProposals({ page: 1, tahun: nextYear });
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-gov-800/30"
              aria-label="Filter Tahun Periode"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={String(yr)}>
                  Tahun {yr}
                </option>
              ))}
              <option value="ALL">Semua Tahun</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                const nextStatus = e.target.value;
                setStatusFilter(nextStatus);
                fetchProposals({ page: 1, status: nextStatus });
              }}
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
              onChange={(e) => {
                const nextWilayah = e.target.value;
                setWilayahFilter(nextWilayah);
                fetchProposals({ page: 1, wilayah: nextWilayah });
              }}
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

        {/* Filter Rentang Tanggal (Guardrail Export & Pencarian) */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
          <span className="font-semibold text-slate-600">Rentang Tanggal:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              const val = e.target.value;
              setDateFrom(val);
              fetchProposals({ page: 1, dateFrom: val });
            }}
            aria-label="Dari Tanggal"
            className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700"
          />
          <span className="text-slate-400">s/d</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              const val = e.target.value;
              setDateTo(val);
              fetchProposals({ page: 1, dateTo: val });
            }}
            aria-label="Sampai Tanggal"
            className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-700"
          />
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
                fetchProposals({ page: 1, dateFrom: "", dateTo: "" });
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
            >
              Reset Tanggal
            </button>
          )}
        </div>

        <div
          className={`overflow-x-auto border border-slate-200 rounded-xl ${
            loading ? "opacity-60" : ""
          }`}
        >
          <table className="w-full min-w-[920px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3.5 px-4">No. Register</th>
                <th className="py-3.5 px-4">Pengusul (RT/RW)</th>
                <th className="py-3.5 px-4">Permasalahan &amp; Alamat</th>
                <th className="py-3.5 px-4">Volume &amp; Dimensi</th>
                <th className="py-3.5 px-4">Foto Lokasi</th>
                <th className="py-3.5 px-4">Status Register</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {proposals.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-slate-500 text-sm"
                  >
                    Tidak ada usulan yang sesuai dengan pencarian atau filter.
                  </td>
                </tr>
              ) : (
                proposals.map((item) => {
                  const primaryPhoto =
                    item.photos.find((ph) => ph.isPrimary) ?? item.photos[0];
                  return (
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
                        {item.revisedAt &&
                          item.status === "MENUNGGU_VERIFIKASI" && (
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

                      <td className="py-3.5 px-4 align-top max-w-xs">
                        <div className="font-bold text-slate-900 leading-snug">
                          {item.judul}
                        </div>
                        <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                          {item.kategori}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Alamat: {item.alamatLokasi}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top text-xs">
                        <div className="font-semibold text-slate-800">
                          Vol: {item.volumeSatuan}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          Dim: {item.dimensi}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-top">
                        {primaryPhoto ? (
                          <a
                            href={primaryPhoto.secureUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-gov-50 transition"
                            title="Buka Foto Lokasi Usulan"
                          >
                            <img
                              src={getOptimizedPhotoUrl(primaryPhoto.secureUrl, 120)}
                              alt={primaryPhoto.fileName}
                              className="w-10 h-10 rounded-lg object-cover shrink-0 bg-slate-200"
                            />
                            <div className="text-[11px] font-semibold text-gov-900 pr-1">
                              <span className="inline-flex items-center gap-1">
                                <ImageIcon className="w-3 h-3 text-emerald-600" />
                                Lihat Foto
                                <ExternalLink className="w-3 h-3" />
                              </span>
                              {item.photos.length > 1 && (
                                <div className="text-[10px] text-slate-500">
                                  +{item.photos.length - 1} foto lain
                                </div>
                              )}
                            </div>
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3 pt-1">
          <span>
            Menampilkan <strong>{proposals.length}</strong> dari{" "}
            <strong>{meta.totalItems}</strong> total usulan (Halaman{" "}
            <strong>{meta.page}</strong> / {meta.totalPages})
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage || loading}
              onClick={() => fetchProposals({ page: meta.page - 1 })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-semibold"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={!meta.hasNextPage || loading}
              onClick={() => fetchProposals({ page: meta.page + 1 })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-semibold"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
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
