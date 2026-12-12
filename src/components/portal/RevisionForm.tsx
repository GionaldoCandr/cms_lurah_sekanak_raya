"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  FileCheck2,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  MessageSquareWarning,
  Paperclip,
  Send,
  Trash2,
} from "lucide-react";
import { PROPOSAL_CATEGORIES } from "@/lib/constants";
import { getProposalFileHref } from "@/lib/format";
import { createProposalSchema } from "@/lib/validations/proposal.schema";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PROPOSAL_EXT = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".jpg",
  ".jpeg",
  ".png",
];
const ALLOWED_IMAGE_EXT = [".jpg", ".jpeg", ".png"];

function hasAllowedExt(filename: string, allowed: readonly string[]) {
  const lower = filename.toLowerCase();
  return allowed.some((ext) => lower.endsWith(ext));
}

export interface RevisionAttachmentItem {
  id: string;
  kind: "PROPOSAL" | "FOTO" | "PENDUKUNG";
  fileName: string;
  filePath: string;
  fileMimeType: string;
}

export interface RevisionProposalData {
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
  catatanAdmin: string | null;
  attachments: RevisionAttachmentItem[];
}

interface RevisionFormProps {
  proposal: RevisionProposalData;
}

export function RevisionForm({ proposal }: RevisionFormProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const replaceFileRef = useRef<HTMLInputElement>(null);
  const replaceFotoRef = useRef<HTMLInputElement>(null);
  const additionalFilesRef = useRef<HTMLInputElement>(null);

  const [judul, setJudul] = useState(proposal.judul);
  const [kategori, setKategori] = useState(proposal.kategori);
  const [lokasi, setLokasi] = useState(proposal.lokasi);
  const [estimasiAnggaran, setEstimasiAnggaran] = useState(
    String(proposal.estimasiAnggaran)
  );
  const [deskripsi, setDeskripsi] = useState(proposal.deskripsi);

  const [replaceProposalFile, setReplaceProposalFile] = useState<File | null>(
    null
  );
  const [replaceFotoFile, setReplaceFotoFile] = useState<File | null>(null);
  const [additionalFiles, setAdditionalFiles] = useState<File[]>([]);
  const [removedAttachmentIds, setRemovedAttachmentIds] = useState<string[]>(
    []
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const activeAttachments = proposal.attachments.filter(
    (att) => !removedAttachmentIds.includes(att.id)
  );
  const supportingAttachments = activeAttachments.filter(
    (att) => att.kind === "PENDUKUNG"
  );

  const hasExistingDoc = Boolean(proposal.filePath);
  const hasExistingPhotoOrSupport =
    Boolean(proposal.fotoPath) ||
    supportingAttachments.length > 0 ||
    activeAttachments.some((a) => a.kind === "FOTO");

  function handleReplaceProposalChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setReplaceProposalFile(null);
      return;
    }
    if (!hasAllowedExt(file.name, ALLOWED_PROPOSAL_EXT)) {
      setErrors((prev) => ({
        ...prev,
        file: "Format file harus PDF, Word (DOC/DOCX), Excel (XLS/XLSX), JPG, atau PNG.",
      }));
      e.target.value = "";
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        file: "Ukuran berkas proposal maksimal 5 MB.",
      }));
      e.target.value = "";
      return;
    }
    setErrors((prev) => ({ ...prev, file: "" }));
    setReplaceProposalFile(file);
  }

  function handleReplaceFotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setReplaceFotoFile(null);
      return;
    }
    if (!hasAllowedExt(file.name, ALLOWED_IMAGE_EXT)) {
      setErrors((prev) => ({
        ...prev,
        foto: "Format foto dokumentasi lokasi harus JPG atau PNG.",
      }));
      e.target.value = "";
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        foto: "Ukuran foto dokumentasi maksimal 5 MB.",
      }));
      e.target.value = "";
      return;
    }
    setErrors((prev) => ({ ...prev, foto: "" }));
    setReplaceFotoFile(file);
  }

  function handleAdditionalFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const valid: File[] = [];
    for (const file of selected) {
      if (!hasAllowedExt(file.name, ALLOWED_PROPOSAL_EXT)) {
        showToast(
          `File "${file.name}" ditolak. Gunakan PDF, Word, Excel, JPG, atau PNG.`,
          "error"
        );
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        showToast(`File "${file.name}" melebihi 5 MB.`, "error");
        continue;
      }
      valid.push(file);
    }

    if (valid.length > 0) {
      setAdditionalFiles((prev) => [...prev, ...valid]);
      setErrors((prev) => ({ ...prev, docs: "" }));
    }
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const parsed = createProposalSchema.safeParse({
      judul,
      kategori,
      lokasi,
      estimasiAnggaran,
      deskripsi,
    });

    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    const willHaveMainDoc = hasExistingDoc || Boolean(replaceProposalFile);
    const willHavePhotoOrExtra =
      hasExistingPhotoOrSupport ||
      Boolean(replaceFotoFile) ||
      additionalFiles.length > 0;

    if (!willHaveMainDoc) {
      nextErrors.file = "Wajib memiliki minimal 1 file usulan/proposal.";
    }

    if (!willHavePhotoOrExtra) {
      nextErrors.foto =
        "Wajib melampirkan minimal 1 foto lokasi atau berkas dokumentasi pendukung sebelum dikirim ulang.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast(
        "Pastikan seluruh isian valid dan dokumen/foto wajib tersedia.",
        "error"
      );
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("judul", parsed.data!.judul);
      formData.append("kategori", parsed.data!.kategori);
      formData.append("lokasi", parsed.data!.lokasi);
      formData.append("estimasiAnggaran", String(parsed.data!.estimasiAnggaran));
      formData.append("deskripsi", parsed.data!.deskripsi);

      if (replaceProposalFile) formData.append("file", replaceProposalFile);
      if (replaceFotoFile) formData.append("foto", replaceFotoFile);
      for (const extra of additionalFiles) {
        formData.append("additionalFiles", extra);
      }
      if (removedAttachmentIds.length > 0) {
        formData.append(
          "removeAttachmentIds",
          JSON.stringify(removedAttachmentIds)
        );
      }

      const res = await fetch(`/api/proposals/${proposal.id}/revisi`, {
        method: "PATCH",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal mengirim ulang hasil revisi.", "error");
        setErrors({ form: data.error || "Gagal memperbarui berkas revisi." });
        return;
      }

      showToast(
        `Revisi ${proposal.nomorRegister} berhasil dikirim ulang! Status kini Menunggu Verifikasi.`,
        "success"
      );
      router.push("/portal");
      router.refresh();
    } catch {
      showToast("Terjadi gangguan jaringan saat mengirim revisi.", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Sorotan Catatan Revisi dari Kelurahan */}
      <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
          <MessageSquareWarning className="w-5 h-5 text-amber-700 shrink-0" />
          <span>Catatan Revisi dari Pihak Kelurahan</span>
        </div>
        <p className="text-xs sm:text-sm text-amber-950 leading-relaxed bg-white/80 rounded-xl p-3.5 border border-amber-200">
          {proposal.catatanAdmin ||
            "Silakan periksa kembali rincian usulan dan lengkapi berkas/foto dokumentasi lokasi yang diperlukan sebelum dikirim ulang."}
        </p>
        <div className="text-[11px] font-semibold text-amber-800">
          Nomor Register tetap sama:{" "}
          <span className="font-mono font-bold bg-amber-200/70 px-2 py-0.5 rounded">
            {proposal.nomorRegister}
          </span>
        </div>
      </div>

      {/* Form Revisi Pre-filled */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Perbaiki Data &amp; Berkas Usulan
            </h2>
            <p className="text-xs text-slate-500">
              Data sebelumnya sudah terisi otomatis; ubah bagian yang perlu
              diperbaiki lalu kirim ulang.
            </p>
          </div>
          <span className="px-3 py-1 rounded-lg bg-gov-100 text-gov-900 font-mono text-xs font-bold">
            {proposal.nomorRegister}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          {errors.form && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errors.form}
            </div>
          )}

          <Input
            id="rev-judul"
            label="Judul Permasalahan / Rencana Pembangunan *"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            error={errors.judul}
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              id="rev-kategori"
              label="Kategori Pembangunan *"
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              error={errors.kategori}
              required
            >
              {PROPOSAL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>

            <Input
              id="rev-anggaran"
              label="Estimasi Anggaran (Rp) *"
              type="number"
              min={100000}
              step={50000}
              value={estimasiAnggaran}
              onChange={(e) => setEstimasiAnggaran(e.target.value)}
              error={errors.estimasiAnggaran}
              required
            />
          </div>

          <Input
            id="rev-lokasi"
            label="Alamat Lokasi, Volume & Dimensi Pekerjaan *"
            value={lokasi}
            onChange={(e) => setLokasi(e.target.value)}
            error={errors.lokasi}
            required
          />

          <div>
            <label
              htmlFor="rev-deskripsi"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Deskripsi Permasalahan &amp; Tingkat Urgensi *
            </label>
            <textarea
              id="rev-deskripsi"
              rows={3}
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              required
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 transition ${
                errors.deskripsi
                  ? "border-rose-400 focus:ring-rose-500/40 focus:border-rose-500"
                  : "border-slate-300 focus:ring-gov-800/30 focus:border-gov-800"
              }`}
            />
            {errors.deskripsi && (
              <p className="text-xs text-rose-600 font-medium mt-1">
                {errors.deskripsi}
              </p>
            )}
          </div>

          {/* Daftar Berkas Sebelumnya */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Berkas Terunggah Sebelumnya
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white border border-slate-200">
                <div className="flex items-center gap-2 min-w-0 text-xs font-semibold text-gov-900">
                  <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                  <div className="min-w-0">
                    <span className="inline-block text-[10px] font-bold uppercase bg-gov-100 text-gov-800 px-1.5 py-0.5 rounded mr-1.5">
                      File Usulan
                    </span>
                    <span className="truncate">{proposal.fileName}</span>
                  </div>
                </div>
                <a
                  href={getProposalFileHref(proposal.filePath, "download")}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold shrink-0"
                >
                  Unduh Lama
                </a>
              </div>

              {proposal.fotoPath && proposal.fotoName && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white border border-slate-200">
                  <div className="flex items-center gap-2 min-w-0 text-xs font-semibold text-gov-900">
                    <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded mr-1.5">
                        Foto Lokasi
                      </span>
                      <span className="truncate">{proposal.fotoName}</span>
                    </div>
                  </div>
                  <a
                    href={getProposalFileHref(proposal.fotoPath, "preview")}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold shrink-0"
                  >
                    Lihat Foto
                  </a>
                </div>
              )}

              {supportingAttachments.map((att) => (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white border border-slate-200"
                >
                  <div className="flex items-center gap-2 min-w-0 text-xs font-semibold text-slate-800">
                    <FileCheck2 className="w-4 h-4 text-gov-700 shrink-0" />
                    <div className="min-w-0">
                      <span className="inline-block text-[10px] font-bold uppercase bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded mr-1.5">
                        Pendukung
                      </span>
                      <span className="truncate">{att.fileName}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={getProposalFileHref(att.filePath, "download")}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                    >
                      Unduh
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setRemovedAttachmentIds((prev) => [...prev, att.id])
                      }
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Hapus lampiran ${att.fileName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Area Wajib Upload Revisi / Tambah Berkas */}
          <div className="rounded-2xl border border-amber-300 bg-amber-50/40 p-4 sm:p-5 space-y-4">
            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900">
                Unggah Berkas Proposal &amp; Foto Dokumentasi Lapangan (PENTING / WAJIB){" "}
                <span className="text-rose-600">*</span>
              </div>
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-100/80 border border-amber-300 text-amber-950 text-xs leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p>
                  <strong>PENTING:</strong> Wajib melampirkan file usulan
                  (Excel/PDF/Word) dan foto bukti kondisi lokasi lapangan agar
                  usulan tidak dikembalikan (revisi) oleh pihak Kelurahan. Anda
                  dapat mengganti file lama atau menambahkan file dokumentasi baru.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                  Ganti File Usulan / Proposal (Opsional Jika Dipertahankan){" "}
                  <span className="text-rose-600">*</span>
                </label>
                <label className="flex flex-col items-center justify-center w-full min-h-[104px] p-4 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer bg-white hover:bg-gov-50 hover:border-gov-700 transition">
                  <div className="flex items-center gap-2 text-gov-800 font-semibold text-xs sm:text-sm text-center">
                    <Paperclip className="w-4 h-4 shrink-0" />
                    <span
                      className={
                        replaceProposalFile
                          ? "text-emerald-700 font-bold truncate max-w-[220px]"
                          : ""
                      }
                    >
                      {replaceProposalFile
                        ? replaceProposalFile.name
                        : "Pilih File Proposal Pengganti"}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 text-center">
                    Excel, PDF, Word, JPG/PNG (Maks. 5 MB)
                  </span>
                  <input
                    ref={replaceFileRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={handleReplaceProposalChange}
                  />
                </label>
                {errors.file && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">
                    {errors.file}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                  {proposal.fotoPath
                    ? "Ganti Foto Lokasi Lapangan"
                    : "Unggah Foto Kondisi Lokasi (Wajib)"}{" "}
                  <span className="text-rose-600">*</span>
                </label>
                <label className="flex flex-col items-center justify-center w-full min-h-[104px] p-4 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer bg-white hover:bg-emerald-50/60 hover:border-emerald-600 transition">
                  <div className="flex items-center gap-2 text-slate-800 font-semibold text-xs sm:text-sm text-center">
                    <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span
                      className={
                        replaceFotoFile
                          ? "text-emerald-700 font-bold truncate max-w-[220px]"
                          : ""
                      }
                    >
                      {replaceFotoFile
                        ? replaceFotoFile.name
                        : proposal.fotoPath
                        ? "Pilih Foto Lokasi Baru"
                        : "Pilih Foto Kondisi Lokasi (Wajib)"}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 text-center">
                    Format: JPG atau PNG (Maks. 5 MB)
                  </span>
                  <input
                    ref={replaceFotoRef}
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    className="hidden"
                    onChange={handleReplaceFotoChange}
                  />
                </label>
                {errors.foto && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">
                    {errors.foto}
                  </p>
                )}
              </div>
            </div>

            {/* Tambah File Dokumentasi Pendukung Baru */}
            <div className="pt-2 border-t border-amber-200/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  Tambah Berkas / Foto Dokumentasi Pendukung Baru
                </span>
                <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold cursor-pointer transition">
                  <FilePlus2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Tambah Lampiran Baru</span>
                  <input
                    ref={additionalFilesRef}
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={handleAdditionalFilesChange}
                  />
                </label>
              </div>

              {additionalFiles.length > 0 && (
                <div className="space-y-1.5">
                  {additionalFiles.map((file, idx) => (
                    <div
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs"
                    >
                      <span className="truncate font-semibold text-emerald-900">
                        + {file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setAdditionalFiles((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer shrink-0"
                        aria-label={`Batal unggah ${file.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <Link
              href="/portal"
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 w-full sm:w-auto transition"
            >
              Batal &amp; Kembali
            </Link>
            <Button
              type="submit"
              variant="emerald"
              loading={submitting}
              className="min-h-[44px] w-full sm:w-auto"
            >
              <Send className="w-4 h-4" />
              <span>Kirim Ulang Hasil Revisi</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
