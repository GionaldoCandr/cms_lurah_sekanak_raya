"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Eye,
  FileCheck,
  FileDown,
  FilePlus2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Lock,
  MessageSquareText,
  Pencil,
  ShieldCheck,
} from "lucide-react";
import type { ProposalStatusType } from "@/lib/constants";
import { formatRupiah, formatTanggalIndonesia } from "@/lib/format";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "./StatusBadge";

export interface ProposalAttachmentView {
  id: string;
  kind: "PROPOSAL" | "FOTO" | "PENDUKUNG";
  fileName: string;
  filePath: string;
  fileMimeType: string;
}

export interface PortalProposalItem {
  id: string;
  nomorRegister: string;
  judul: string;
  kategori: string;
  lokasi: string;
  estimasiAnggaran: number;
  deskripsi: string;
  fileName: string;
  filePath: string;
  fileMimeType: string;
  fotoName: string | null;
  fotoPath: string | null;
  fotoMimeType: string | null;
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
  attachments: ProposalAttachmentView[];
}

interface ProposalHistoryTableProps {
  proposals: PortalProposalItem[];
  username: string;
}

export function ProposalHistoryTable({
  proposals,
  username,
}: ProposalHistoryTableProps) {
  const [selectedDetail, setSelectedDetail] =
    useState<PortalProposalItem | null>(null);
  const [selectedProof, setSelectedProof] =
    useState<PortalProposalItem | null>(null);

  if (proposals.length === 0) {
    return (
      <div className="p-8 sm:p-12 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <FolderOpen className="w-7 h-7" />
        </div>
        <h3 className="font-bold text-slate-800 text-base">
          Belum Ada Berkas Rencana Pembangunan
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
          Wilayah {username} belum mengirimkan usulan Musrenbang. Klik tombol di
          bawah untuk mengirim dan meregister berkas pertama Anda.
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

  function getAdditionalAttachments(item: PortalProposalItem) {
    return item.attachments.filter((att) => att.kind === "PENDUKUNG");
  }

  return (
    <>
      <div className="divide-y divide-slate-100">
        {proposals.map((item) => {
          const extraAttachments = getAdditionalAttachments(item);
          return (
            <div
              key={item.id}
              className="p-4 sm:p-5 hover:bg-slate-50/80 transition flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="space-y-2.5 min-w-0 flex-1">
                {/* Baris Header Kartu: Nomor Register + Tanggal + Status + Card Aksi Kondisional */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-gov-100 text-gov-900 font-mono text-xs font-bold">
                    {item.nomorRegister}
                  </span>
                  <span className="text-xs text-slate-400">
                    • {formatTanggalIndonesia(item.createdAt)}
                  </span>
                  <StatusBadge status={item.status} />

                  {/* Kondisi 1: PERLU_REVISI -> Card mencolok Perbaiki / Revisi Berkas */}
                  {item.status === "PERLU_REVISI" && (
                    <Link
                      href={`/portal/revisi/${item.id}`}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border-2 border-amber-400 text-xs font-extrabold shadow-sm transition"
                    >
                      <Pencil className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span>Perbaiki / Revisi Berkas</span>
                    </Link>
                  )}

                  {/* Kondisi 2: DITERIMA -> Card status sah Terverifikasi • Lihat Bukti */}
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

                  {/* Kondisi 3: MENUNGGU_VERIFIKASI -> Tidak menampilkan card/tombol aksi di samping nomor register */}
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
                    <strong className="text-slate-700">Lokasi:</strong>{" "}
                    {item.lokasi}
                  </span>
                  <span>
                    <strong className="text-slate-700">Estimasi:</strong>{" "}
                    <span className="text-emerald-700 font-semibold">
                      {formatRupiah(item.estimasiAnggaran)}
                    </span>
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

                {/* Lampiran File (Full width on mobile) */}
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-0.5">
                  <a
                    href={`/api/files/${encodeURIComponent(item.filePath)}`}
                    className="inline-flex items-center justify-between sm:justify-start gap-2 min-h-[40px] w-full sm:w-auto text-xs text-gov-800 bg-gov-50 hover:bg-gov-100 px-3 py-1.5 rounded-xl border border-gov-100 font-medium transition"
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <FileCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate max-w-[220px]">
                        {item.fileName}
                      </span>
                    </span>
                    <FileDown className="w-3.5 h-3.5 text-gov-700 shrink-0" />
                  </a>

                  {item.fotoPath && item.fotoName && (
                    <a
                      href={`/api/files/${encodeURIComponent(item.fotoPath)}?mode=preview`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-between sm:justify-start gap-2 min-h-[40px] w-full sm:w-auto text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl border border-slate-200 font-medium transition"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate max-w-[180px]">
                          {item.fotoName}
                        </span>
                      </span>
                    </a>
                  )}

                  {extraAttachments.length > 0 && (
                    <span className="inline-flex items-center min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-600">
                      +{extraAttachments.length} Lampiran Pendukung
                    </span>
                  )}
                </div>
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
        })}
      </div>

      {/* Modal Detail Register */}
      <Modal
        open={Boolean(selectedDetail)}
        onClose={() => setSelectedDetail(null)}
        title={selectedDetail?.nomorRegister || "Detail Berkas"}
        subtitle={
          selectedDetail
            ? `Dikirim ${formatTanggalIndonesia(selectedDetail.createdAt)} • Detail Usulan Musrenbang`
            : undefined
        }
        icon={<FileText className="w-5 h-5 text-amber-400" />}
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
                Judul Rencana Pembangunan
              </div>
              <div className="font-bold text-slate-900 text-base mt-0.5">
                {selectedDetail.judul}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
              <div>
                <div className="text-[11px] text-slate-500">Kategori</div>
                <div className="font-semibold text-slate-800 text-xs mt-0.5">
                  {selectedDetail.kategori}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">
                  Estimasi Anggaran
                </div>
                <div className="font-bold text-emerald-700 text-xs mt-0.5">
                  {formatRupiah(selectedDetail.estimasiAnggaran)}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] text-slate-500">
                  Lokasi &amp; Volume/Dimensi
                </div>
                <div className="font-semibold text-slate-800 text-xs mt-0.5">
                  {selectedDetail.lokasi}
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
                Seluruh Berkas Lampiran Terdaftar:
              </div>

              {(selectedDetail.attachments.length > 0
                ? selectedDetail.attachments
                : [
                    {
                      id: "main",
                      kind: "PROPOSAL" as const,
                      fileName: selectedDetail.fileName,
                      filePath: selectedDetail.filePath,
                      fileMimeType: selectedDetail.fileMimeType,
                    },
                    ...(selectedDetail.fotoPath && selectedDetail.fotoName
                      ? [
                          {
                            id: "foto",
                            kind: "FOTO" as const,
                            fileName: selectedDetail.fotoName,
                            filePath: selectedDetail.fotoPath,
                            fileMimeType:
                              selectedDetail.fotoMimeType || "image/jpeg",
                          },
                        ]
                      : []),
                  ]
              ).map((att) => (
                <div
                  key={att.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-white gap-2"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-gov-900 min-w-0">
                    {att.kind === "FOTO" ? (
                      <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span className="truncate">{att.fileName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(att.fileMimeType === "application/pdf" ||
                      att.fileMimeType.startsWith("image/")) && (
                      <a
                        href={`/api/files/${encodeURIComponent(att.filePath)}?mode=preview`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                      >
                        Lihat
                      </a>
                    )}
                    <a
                      href={`/api/files/${encodeURIComponent(att.filePath)}`}
                      className="px-2.5 py-1.5 rounded-lg bg-gov-900 hover:bg-gov-800 text-white text-xs font-semibold"
                    >
                      Unduh
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {selectedDetail.status === "PERLU_REVISI" && (
              <div className="pt-2 border-t border-slate-100">
                <Link
                  href={`/portal/revisi/${selectedDetail.id}`}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Perbaiki / Revisi Berkas Ini</span>
                </Link>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal Bukti Register Resmi (Khusus Status DITERIMA - Read-Only & Terkunci) */}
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
                <div className="text-slate-500 mb-0.5">Judul Pembangunan</div>
                <div className="font-bold text-slate-900 text-sm">
                  {selectedProof.judul}
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-0.5">Lokasi &amp; Dimensi</div>
                <div className="font-semibold text-slate-800">
                  {selectedProof.lokasi}
                </div>
              </div>
              <div className="flex justify-between gap-2 pt-1">
                <span className="text-slate-500">Estimasi Anggaran</span>
                <span className="font-extrabold text-emerald-700 text-sm">
                  {formatRupiah(selectedProof.estimasiAnggaran)}
                </span>
              </div>
            </div>

            {selectedProof.catatanAdmin && (
              <div className="p-3.5 rounded-xl bg-gov-50 border border-gov-100 text-xs text-gov-900">
                <div className="font-bold mb-0.5">Catatan Pengesahan Admin:</div>
                <p className="leading-relaxed">{selectedProof.catatanAdmin}</p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <a
                href={`/api/files/${encodeURIComponent(selectedProof.filePath)}`}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold w-full sm:w-auto"
              >
                <FileDown className="w-4 h-4 text-amber-400" />
                <span>Unduh File Proposal Terdaftar</span>
              </a>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
