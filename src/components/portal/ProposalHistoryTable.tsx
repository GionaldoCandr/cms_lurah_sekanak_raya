"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FilePlus2,
  FolderOpen,
  Image as ImageIcon,
  Lock,
  MessageSquareText,
  Pencil,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { ProposalStatusType } from "@/lib/constants";
import {
  formatTanggalIndonesia,
  getOptimizedPhotoUrl,
} from "@/lib/format";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "./StatusBadge";

export interface ProposalPhotoView {
  id: string;
  secureUrl: string;
  fileName: string;
  mimeType: string;
  bytes: number;
  isPrimary: boolean;
}

export interface PortalProposalItem {
  id: string;
  nomorRegister: string;
  judul: string;
  kategori: string;
  alamatLokasi: string;
  volumeSatuan: string;
  dimensi: string;
  deskripsi: string;
  status: ProposalStatusType;
  catatanAdmin: string | null;
  revisedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    username: string;
    wilayah: string;
    namaKetua: string;
  };
  photos: ProposalPhotoView[];
}

export interface PaginationMetaView {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

interface ProposalHistoryTableProps {
  initialProposals: PortalProposalItem[];
  initialMeta: PaginationMetaView;
  username: string;
}

export function ProposalHistoryTable({
  initialProposals,
  initialMeta,
  username,
}: ProposalHistoryTableProps) {
  const [proposals, setProposals] = useState<PortalProposalItem[]>(initialProposals);
  const [meta, setMeta] = useState<PaginationMetaView>(initialMeta);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);

  const [selectedDetail, setSelectedDetail] =
    useState<PortalProposalItem | null>(null);
  const [selectedProof, setSelectedProof] =
    useState<PortalProposalItem | null>(null);

  async function fetchPage(nextPage: number, nextSearch: string, nextStatus: string) {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        limit: String(meta.limit || 10),
      });
      if (nextSearch.trim()) params.set("search", nextSearch.trim());
      if (nextStatus !== "ALL") params.set("status", nextStatus);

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
    fetchPage(1, search, statusFilter);
  }

  function handleStatusChange(nextStatus: string) {
    setStatusFilter(nextStatus);
    fetchPage(1, search, nextStatus);
  }

  if (initialProposals.length === 0 && !search && statusFilter === "ALL") {
    return (
      <div className="p-8 sm:p-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <FolderOpen className="w-7 h-7" />
        </div>
        <h3 className="font-bold text-slate-800 text-base">
          Belum Ada Usulan Pembangunan
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
          Wilayah {username} belum mengirimkan usulan Musrenbang. Klik tombol di
          bawah untuk mengirim usulan pertama Anda beserta Foto Lokasi.
        </p>
        <Link
          href="/portal/ajukan"
          className="inline-flex items-center justify-center gap-2 min-h-[44px] mt-5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm w-full sm:w-auto transition"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Ajukan Usulan Sekarang</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      {/* Filter & Search Bar */}
      <div className="p-4 sm:px-6 border-b border-slate-200 bg-white flex flex-col sm:flex-row gap-3 justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. register, judul, atau alamat..."
              className="w-full min-h-[40px] pl-10 pr-3 py-1.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gov-800/30"
            />
          </div>
          <button
            type="submit"
            className="min-h-[40px] px-4 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold cursor-pointer transition"
          >
            Cari
          </button>
        </form>

        <select
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-gov-800/30"
          aria-label="Filter Status Usulan"
        >
          <option value="ALL">Semua Status</option>
          <option value="MENUNGGU_VERIFIKASI">Menunggu Verifikasi</option>
          <option value="DITERIMA">Diterima / Register</option>
          <option value="PERLU_REVISI">Perlu Revisi</option>
        </select>
      </div>

      {/* List */}
      <div className={`divide-y divide-slate-100 ${loading ? "opacity-60" : ""}`}>
        {proposals.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Tidak ada usulan yang sesuai dengan pencarian atau filter.
          </div>
        ) : (
          proposals.map((item) => {
            const primaryPhoto =
              item.photos.find((ph) => ph.isPrimary) ?? item.photos[0];
            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 hover:bg-slate-50/80 transition flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="space-y-2.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-gov-100 text-gov-900 font-mono text-xs font-bold">
                      {item.nomorRegister}
                    </span>
                    <span className="text-xs text-slate-400">
                      • {formatTanggalIndonesia(item.createdAt)}
                    </span>
                    <StatusBadge status={item.status} />

                    {item.status === "PERLU_REVISI" && (
                      <Link
                        href={`/portal/revisi/${item.id}`}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border-2 border-amber-400 text-xs font-extrabold shadow-sm transition"
                      >
                        <Pencil className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>Perbaiki / Revisi Usulan</span>
                      </Link>
                    )}

                    {item.status === "DITERIMA" && (
                      <button
                        type="button"
                        onClick={() => setSelectedProof(item)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-400 text-xs font-extrabold shadow-sm transition cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Terverifikasi • Lihat Bukti</span>
                      </button>
                    )}
                  </div>

                  <h4 className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                    {item.judul}
                  </h4>

                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>
                      <strong className="text-slate-700">Kategori:</strong>{" "}
                      {item.kategori}
                    </span>
                    <span>
                      <strong className="text-slate-700">Alamat:</strong>{" "}
                      {item.alamatLokasi}
                    </span>
                    <span>
                      <strong className="text-slate-700">Volume:</strong>{" "}
                      {item.volumeSatuan}
                    </span>
                    <span>
                      <strong className="text-slate-700">Dimensi:</strong>{" "}
                      {item.dimensi}
                    </span>
                  </div>

                  {item.revisedAt && item.status === "MENUNGGU_VERIFIKASI" && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-gov-800 bg-gov-50 px-2.5 py-1 rounded-lg border border-gov-100">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        Telah direvisi &amp; dikirim ulang pada{" "}
                        {formatTanggalIndonesia(item.revisedAt)}
                      </span>
                    </div>
                  )}

                  {item.catatanAdmin && (
                    <div
                      className={`flex items-start gap-2 text-xs px-3 py-2.5 rounded-xl border ${
                        item.status === "PERLU_REVISI"
                          ? "bg-rose-50 border-rose-200 text-rose-800"
                          : "bg-gov-50 border-gov-100 text-gov-900"
                      }`}
                    >
                      <MessageSquareText className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Catatan Kelurahan:</span>{" "}
                        {item.catatanAdmin}
                      </div>
                    </div>
                  )}

                  {primaryPhoto && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <a
                        href={primaryPhoto.secureUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 min-h-[38px] text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl border border-slate-200 font-medium transition"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate max-w-[200px]">
                          {primaryPhoto.fileName}
                        </span>
                        <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                      </a>
                      {item.photos.length > 1 && (
                        <span className="text-[11px] font-semibold text-slate-500">
                          +{item.photos.length - 1} foto tambahan
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="shrink-0 w-full md:w-auto pt-1 md:pt-0">
                  <button
                    type="button"
                    onClick={() => setSelectedDetail(item)}
                    className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Detail Register</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Bar */}
      <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <span>
          Menampilkan <strong>{proposals.length}</strong> dari{" "}
          <strong>{meta.totalItems}</strong> usulan (Halaman{" "}
          <strong>{meta.page}</strong> / {meta.totalPages})
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!meta.hasPrevPage || loading}
            onClick={() => fetchPage(meta.page - 1, search, statusFilter)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-semibold"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Sebelumnya</span>
          </button>
          <button
            type="button"
            disabled={!meta.hasNextPage || loading}
            onClick={() => fetchPage(meta.page + 1, search, statusFilter)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed font-semibold"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Modal Detail Register */}
      <Modal
        open={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={selectedDetail?.nomorRegister || "Detail Usulan"}
        subtitle={
          selectedDetail
            ? `Dikirim ${formatTanggalIndonesia(selectedDetail.createdAt)} • Detail Usulan Musrenbang`
            : undefined
        }
        icon={<ImageIcon className="w-5 h-5 text-amber-400" />}
      >
        {selectedDetail && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Nomor Register</div>
                <div className="font-mono font-bold text-gov-900">
                  {selectedDetail.nomorRegister}
                </div>
              </div>
              <StatusBadge status={selectedDetail.status} />
            </div>

            <div>
              <div className="text-xs text-slate-500">
                Permasalahan / Judul Usulan
              </div>
              <div className="font-bold text-slate-900 text-base mt-0.5">
                {selectedDetail.judul}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
              <div className="sm:col-span-2">
                <div className="text-[11px] text-slate-500">Kategori</div>
                <div className="font-semibold text-slate-800 text-xs mt-0.5">
                  {selectedDetail.kategori}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] text-slate-500">Alamat Lokasi</div>
                <div className="font-semibold text-slate-800 text-xs mt-0.5">
                  {selectedDetail.alamatLokasi}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Volume / Satuan</div>
                <div className="font-semibold text-slate-800 text-xs mt-0.5">
                  {selectedDetail.volumeSatuan}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Dimensi</div>
                <div className="font-semibold text-slate-800 text-xs mt-0.5">
                  {selectedDetail.dimensi}
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">
                Keterangan / Tingkat Urgensi
              </div>
              <p className="text-slate-700 text-xs leading-relaxed mt-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
                {selectedDetail.deskripsi}
              </p>
            </div>

            {selectedDetail.catatanAdmin && (
              <div>
                <div className="text-xs text-slate-500">
                  Catatan Verifikasi Kelurahan
                </div>
                <p className="text-xs leading-relaxed mt-1 bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-xl font-medium">
                  {selectedDetail.catatanAdmin}
                </p>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <div className="text-xs font-bold text-slate-700">
                Foto Lokasi Usulan ({selectedDetail.photos.length} Foto):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedDetail.photos.map((photo) => (
                  <a
                    key={photo.id}
                    href={photo.secureUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group block rounded-xl border border-slate-200 overflow-hidden bg-slate-50 hover:border-gov-700 transition"
                  >
                    <img
                      src={getOptimizedPhotoUrl(photo.secureUrl, 500)}
                      alt={photo.fileName}
                      className="w-full h-36 object-cover"
                    />
                    <div className="p-2 text-[11px] font-semibold text-gov-900 flex items-center justify-between gap-2 bg-white">
                      <span className="truncate">{photo.fileName}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400 group-hover:text-gov-900" />
                    </div>
                  </a>
                ))}
              </div>
            </div>

            {selectedDetail.status === "PERLU_REVISI" && (
              <div className="pt-2 border-t border-slate-100">
                <Link
                  href={`/portal/revisi/${selectedDetail.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Perbaiki / Revisi Usulan Ini</span>
                </Link>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal Bukti Register Resmi (Khusus Status DITERIMA) */}
      <Modal
        open={Boolean(selectedProof)}
        onClose={() => setSelectedProof(null)}
        title="Bukti Register Resmi E-Musrenbang"
        subtitle={
          selectedProof
            ? `Nomor Register ${selectedProof.nomorRegister} • Kelurahan Sekanak Raya`
            : undefined
        }
        icon={<ShieldCheck className="w-5 h-5 text-emerald-400" />}
        maxWidthClass="max-w-lg"
      >
        {selectedProof && (
          <div className="space-y-4 text-sm">
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-4 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                  Dokumen Sah &amp; Teregister Resmi
                </div>
                <div className="font-mono text-lg font-extrabold text-slate-900">
                  {selectedProof.nomorRegister}
                </div>
                <p className="text-xs text-emerald-900 leading-relaxed">
                  Usulan telah diverifikasi oleh Kelurahan Sekanak Raya dan
                  terdaftar untuk dibahas pada Forum Musrenbang.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-600">
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>
                Data usulan terkunci permanen (read-only) setelah disahkan.
              </span>
            </div>

            <div className="space-y-2.5 bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Pengusul Wilayah</span>
                <span className="font-bold text-slate-900 text-right">
                  {selectedProof.user.username} ({selectedProof.user.wilayah})
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Ketua Pengurus</span>
                <span className="font-semibold text-slate-800 text-right">
                  {selectedProof.user.namaKetua}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Tanggal Pengajuan</span>
                <span className="font-semibold text-slate-800">
                  {formatTanggalIndonesia(selectedProof.createdAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Tanggal Disahkan</span>
                <span className="font-semibold text-emerald-700">
                  {formatTanggalIndonesia(selectedProof.updatedAt)}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <div className="text-slate-500 mb-0.5">Permasalahan / Usulan</div>
                <div className="font-bold text-slate-900 text-sm">
                  {selectedProof.judul}
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-0.5">Alamat</div>
                <div className="font-semibold text-slate-800">
                  {selectedProof.alamatLokasi}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <div className="text-slate-500 mb-0.5">Volume / Satuan</div>
                  <div className="font-semibold text-slate-800">
                    {selectedProof.volumeSatuan}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 mb-0.5">Dimensi</div>
                  <div className="font-semibold text-slate-800">
                    {selectedProof.dimensi}
                  </div>
                </div>
              </div>
            </div>

            {selectedProof.catatanAdmin && (
              <div className="p-3.5 rounded-xl bg-gov-50 border border-gov-100 text-xs text-gov-900">
                <div className="font-bold mb-0.5">Catatan Pengesahan Admin:</div>
                <p className="leading-relaxed">{selectedProof.catatanAdmin}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
