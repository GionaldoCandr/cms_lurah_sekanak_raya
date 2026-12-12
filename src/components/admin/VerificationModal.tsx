"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, FileText, Image as ImageIcon, ShieldCheck } from "lucide-react";
import type { ProposalStatusType } from "@/lib/constants";
import {
  formatRupiah,
  formatTanggalIndonesia,
  getProposalFileHref,
} from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { StatusBadge } from "@/components/portal/StatusBadge";
import type { ProposalAttachmentView } from "@/components/portal/ProposalHistoryTable";

export interface AdminProposalItem {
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
  user: {
    id: string;
    username: string;
    wilayah: string;
    namaKetua: string;
    noHp?: string | null;
  };
  attachments: ProposalAttachmentView[];
}

interface VerificationModalProps {
  proposal: AdminProposalItem | null;
  onClose: () => void;
  onUpdated: (updated: AdminProposalItem) => void;
}

export function VerificationModal({
  proposal,
  onClose,
  onUpdated,
}: VerificationModalProps) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<ProposalStatusType>("MENUNGGU_VERIFIKASI");
  const [catatanAdmin, setCatatanAdmin] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (proposal) {
      setStatus(proposal.status);
      setCatatanAdmin(proposal.catatanAdmin || "");
    }
  }, [proposal]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!proposal) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/proposals/${proposal.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, catatanAdmin }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal menyimpan verifikasi.", "error");
        return;
      }

      onUpdated({
        ...proposal,
        status: data.proposal.status,
        catatanAdmin: data.proposal.catatanAdmin,
      });
      showToast(
        `Status ${proposal.nomorRegister} berhasil diperbarui.`,
        "success"
      );
      onClose();
    } catch {
      showToast("Terjadi gangguan jaringan saat memverifikasi.", "error");
    } finally {
      setSaving(false);
    }
  }

  const attachmentList: ProposalAttachmentView[] = proposal
    ? proposal.attachments.length > 0
      ? proposal.attachments
      : [
          {
            id: "main",
            kind: "PROPOSAL",
            fileName: proposal.fileName,
            filePath: proposal.filePath,
            fileMimeType: proposal.fileMimeType,
          },
          ...(proposal.fotoPath && proposal.fotoName
            ? [
                {
                  id: "foto",
                  kind: "FOTO" as const,
                  fileName: proposal.fotoName,
                  filePath: proposal.fotoPath,
                  fileMimeType: proposal.fotoMimeType || "image/jpeg",
                },
              ]
            : []),
        ]
    : [];

  return (
    <Modal
      open={Boolean(proposal)}
      onClose={onClose}
      title={proposal ? `Verifikasi ${proposal.nomorRegister}` : "Verifikasi Berkas"}
      subtitle={
        proposal
          ? `${proposal.user.username} (${proposal.user.wilayah}) • ${formatTanggalIndonesia(proposal.createdAt)}`
          : undefined
      }
      icon={<ShieldCheck className="w-5 h-5 text-amber-400" />}
      maxWidthClass="max-w-xl"
    >
      {proposal && (
        <div className="space-y-5 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <div className="text-xs text-slate-500">Pengusul Wilayah</div>
              <div className="font-bold text-slate-900">
                {proposal.user.username} — {proposal.user.wilayah}
              </div>
              <div className="text-xs text-slate-600">
                Ketua: {proposal.user.namaKetua}
                {proposal.user.noHp ? ` • HP: ${proposal.user.noHp}` : ""}
              </div>
            </div>
            <StatusBadge status={proposal.status} />
          </div>

          {proposal.revisedAt && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Berkas telah diperbaiki &amp; dikirim ulang oleh RT/RW pada{" "}
                {formatTanggalIndonesia(proposal.revisedAt)}.
              </span>
            </div>
          )}

          <div>
            <div className="text-xs text-slate-500">
              Judul Rencana Pembangunan
            </div>
            <div className="font-bold text-slate-900 text-base mt-0.5">
              {proposal.judul}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
            <div>
              <div className="text-[11px] text-slate-500">Kategori</div>
              <div className="font-semibold text-slate-800 text-xs mt-0.5">
                {proposal.kategori}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">
                Estimasi Anggaran
              </div>
              <div className="font-bold text-emerald-700 text-xs mt-0.5">
                {formatRupiah(proposal.estimasiAnggaran)}
              </div>
            </div>
            <div className="sm:col-span-2">
              <div className="text-[11px] text-slate-500">Lokasi &amp; Dimensi</div>
              <div className="font-semibold text-slate-800 text-xs mt-0.5">
                {proposal.lokasi}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500">Deskripsi / Urgensi</div>
            <p className="text-slate-700 text-xs leading-relaxed mt-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
              {proposal.deskripsi}
            </p>
          </div>

          {/* Seluruh Lampiran Berkas */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">
              Berkas Lampiran Proposal &amp; Dokumentasi ({attachmentList.length} File):
            </div>

            {attachmentList.map((att) => (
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
                  <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                    {att.kind}
                  </span>
                  <span className="truncate">{att.fileName}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {(att.fileMimeType === "application/pdf" ||
                    att.fileMimeType.startsWith("image/")) && (
                    <a
                      href={getProposalFileHref(att.filePath, "preview")}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
                    >
                      Preview
                    </a>
                  )}
                  <a
                    href={getProposalFileHref(att.filePath, "download")}
                    className="px-2.5 py-1.5 rounded-lg bg-gov-900 hover:bg-gov-800 text-white text-xs font-semibold"
                  >
                    Unduh
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Form Verifikasi Admin */}
          <form
            onSubmit={handleSave}
            className="pt-4 border-t border-slate-200 space-y-4"
          >
            <Select
              id="verif-status"
              label="Keputusan Status Verifikasi *"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProposalStatusType)}
            >
              <option value="MENUNGGU_VERIFIKASI">Menunggu Verifikasi</option>
              <option value="DITERIMA">
                Diterima / Teregister Musrenbang
              </option>
              <option value="PERLU_REVISI">
                Perlu Revisi / Lengkapi Berkas
              </option>
            </Select>

            <div>
              <label
                htmlFor="verif-catatan"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Catatan Pihak Kelurahan (Terlihat oleh Pengurus RT/RW)
              </label>
              <textarea
                id="verif-catatan"
                rows={3}
                placeholder="Contoh: Berkas lengkap, masuk agenda prioritas Musrenbang Kelurahan 2026. / Mohon lampirkan foto titik nol lokasi."
                value={catatanAdmin}
                onChange={(e) => setCatatanAdmin(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-gov-800/30 focus:border-gov-800"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="min-h-[42px] w-full sm:w-auto"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="emerald"
                loading={saving}
                className="min-h-[42px] w-full sm:w-auto"
              >
                Simpan Hasil Verifikasi
              </Button>
            </div>
          </form>
        </div>
      )}
    </Modal>
  );
}
