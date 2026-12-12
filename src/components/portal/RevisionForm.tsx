"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  Image as ImageIcon,
  MessageSquareWarning,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { PROPOSAL_CATEGORIES } from "@/lib/constants";
import {
  isAllowedPhotoFile,
  uploadPhotoToCloudinary,
} from "@/lib/client-image-upload";
import { getRevisiDraftKey } from "@/lib/draft-storage";
import { useProposalDraftCache } from "@/lib/use-proposal-draft-cache";
import { formatFileSize, getOptimizedPhotoUrl } from "@/lib/format";
import { proposalFieldsSchema } from "@/lib/validations/proposal.schema";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { DraftStatusBanner } from "./DraftStatusBanner";
import type { ProposalPhotoView } from "./ProposalHistoryTable";

export interface RevisionProposalData {
  id: string;
  nomorRegister: string;
  judul: string;
  kategori: string;
  alamatLokasi: string;
  volumeSatuan: string;
  dimensi: string;
  deskripsi: string;
  catatanAdmin: string | null;
  photos: ProposalPhotoView[];
}

interface RevisionFormProps {
  proposal: RevisionProposalData;
  userId?: string;
}

export function RevisionForm({ proposal, userId = "guest" }: RevisionFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const draftKey = getRevisiDraftKey(userId, proposal.id);

  const replaceFotoRef = useRef<HTMLInputElement>(null);
  const additionalPhotosRef = useRef<HTMLInputElement>(null);

  const [judul, setJudul] = useState(proposal.judul);
  const [kategori, setKategori] = useState(proposal.kategori);
  const [alamatLokasi, setAlamatLokasi] = useState(proposal.alamatLokasi);
  const [volumeSatuan, setVolumeSatuan] = useState(proposal.volumeSatuan);
  const [dimensi, setDimensi] = useState(proposal.dimensi);
  const [deskripsi, setDeskripsi] = useState(proposal.deskripsi);

  const [replaceFotoFile, setReplaceFotoFile] = useState<File | null>(null);
  const [additionalPhotos, setAdditionalPhotos] = useState<File[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState("");

  const validExistingPhotoIds = useMemo(
    () => proposal.photos.map((p) => p.id),
    [proposal.photos]
  );

  const { draftSavedAt, draftRestored, clearDraft } = useProposalDraftCache({
    draftKey,
    currentText: {
      judul,
      kategori,
      alamatLokasi,
      volumeSatuan,
      dimensi,
      deskripsi,
      removedPhotoIds,
    },
    baselineText: {
      judul: proposal.judul,
      kategori: proposal.kategori,
      alamatLokasi: proposal.alamatLokasi,
      volumeSatuan: proposal.volumeSatuan,
      dimensi: proposal.dimensi,
      deskripsi: proposal.deskripsi,
      removedPhotoIds: [],
    },
    primaryPhoto: replaceFotoFile,
    extraPhotos: additionalPhotos,
    validExistingPhotoIds,
    restoredToastMessage:
      "Draf perbaikan revisi sebelumnya otomatis dipulihkan dari cache.",
    onRestoreText: (restored) => {
      setJudul(restored.judul);
      setKategori(restored.kategori);
      setAlamatLokasi(restored.alamatLokasi);
      setVolumeSatuan(restored.volumeSatuan);
      setDimensi(restored.dimensi);
      setDeskripsi(restored.deskripsi);
      setRemovedPhotoIds(restored.removedPhotoIds || []);
    },
    onRestoreFiles: (primary, extras) => {
      if (primary) setReplaceFotoFile(primary);
      if (extras.length > 0) setAdditionalPhotos(extras);
    },
    onNotifyInfo: (msg) => showToast(msg, "info"),
  });

  async function handleResetRevisionDraft() {
    setJudul(proposal.judul);
    setKategori(proposal.kategori);
    setAlamatLokasi(proposal.alamatLokasi);
    setVolumeSatuan(proposal.volumeSatuan);
    setDimensi(proposal.dimensi);
    setDeskripsi(proposal.deskripsi);
    setReplaceFotoFile(null);
    setAdditionalPhotos([]);
    setRemovedPhotoIds([]);
    setErrors({});
    if (replaceFotoRef.current) replaceFotoRef.current.value = "";
    if (additionalPhotosRef.current) additionalPhotosRef.current.value = "";
    await clearDraft();
    showToast("Draf revisi dikembalikan ke data awal usulan.", "info");
  }

  const replacePreviewUrl = useMemo(
    () => (replaceFotoFile ? URL.createObjectURL(replaceFotoFile) : null),
    [replaceFotoFile]
  );

  useEffect(() => {
    return () => {
      if (replacePreviewUrl) URL.revokeObjectURL(replacePreviewUrl);
    };
  }, [replacePreviewUrl]);

  const additionalPreviewUrls = useMemo(
    () => additionalPhotos.map((f) => URL.createObjectURL(f)),
    [additionalPhotos]
  );

  useEffect(() => {
    return () => {
      additionalPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [additionalPreviewUrls]);

  const primaryPhoto =
    proposal.photos.find((p) => p.isPrimary) ?? proposal.photos[0] ?? null;
  const extraExistingPhotos = proposal.photos.filter(
    (p) => !p.isPrimary && !removedPhotoIds.includes(p.id)
  );

  function handleReplaceFotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    const check = isAllowedPhotoFile(file);
    if (!check.valid) {
      setErrors((prev) => ({ ...prev, foto: check.error }));
      e.target.value = "";
      return;
    }
    setErrors((prev) => ({ ...prev, foto: "" }));
    setReplaceFotoFile(file);
  }

  function handleAdditionalPhotosChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const valid: File[] = [];
    for (const file of selected) {
      if (extraExistingPhotos.length + additionalPhotos.length + valid.length >= 4) {
        showToast("Maksimal 4 foto tambahan.", "error");
        break;
      }
      const check = isAllowedPhotoFile(file);
      if (!check.valid) {
        showToast(`"${file.name}": ${check.error}`, "error");
        continue;
      }
      valid.push(file);
    }

    if (valid.length > 0) {
      setAdditionalPhotos((prev) => [...prev, ...valid]);
    }
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setErrors({});

    const parsed = proposalFieldsSchema.safeParse({
      judul,
      kategori,
      alamatLokasi,
      volumeSatuan,
      dimensi,
      deskripsi,
    });

    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    const willHavePhoto =
      Boolean(primaryPhoto) ||
      Boolean(replaceFotoFile) ||
      extraExistingPhotos.length > 0 ||
      additionalPhotos.length > 0;

    if (!willHavePhoto) {
      nextErrors.foto = "Wajib melampirkan minimal 1 Foto Lokasi Usulan.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast("Pastikan seluruh isian valid dan foto lokasi tersedia.", "error");
      return;
    }

    setSubmitting(true);
    try {
      let replacePrimaryPhoto = null;
      if (replaceFotoFile) {
        setUploadStatusText("Mengunggah Foto Lokasi Pengganti ke Cloudinary...");
        replacePrimaryPhoto = await uploadPhotoToCloudinary(replaceFotoFile, {
          judul: parsed.data!.judul,
          roleLabel: "utama",
        });
      }

      const addExtraPhotos = [];
      for (let i = 0; i < additionalPhotos.length; i++) {
        setUploadStatusText(
          `Mengunggah foto tambahan (${i + 1}/${additionalPhotos.length})...`
        );
        const uploaded = await uploadPhotoToCloudinary(additionalPhotos[i], {
          judul: parsed.data!.judul,
          roleLabel: "tambahan",
        });
        addExtraPhotos.push(uploaded);
      }

      setUploadStatusText("Menyimpan hasil revisi ke server...");
      const res = await fetch(`/api/proposals/${proposal.id}/revisi`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul: parsed.data!.judul,
          kategori: parsed.data!.kategori,
          alamatLokasi: parsed.data!.alamatLokasi,
          volumeSatuan: parsed.data!.volumeSatuan,
          dimensi: parsed.data!.dimensi,
          deskripsi: parsed.data!.deskripsi,
          replacePrimaryPhoto,
          addExtraPhotos,
          removePhotoIds: removedPhotoIds,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal mengirim ulang hasil revisi.", "error");
        setErrors({ form: data.error || "Gagal memperbarui data revisi." });
        return;
      }

      await clearDraft();

      showToast(
        `Revisi ${proposal.nomorRegister} berhasil dikirim ulang! Status kini Menunggu Verifikasi.`,
        "success"
      );
      router.push("/portal");
      router.refresh();
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Terjadi gangguan jaringan saat mengirim revisi.";
      showToast(msg, "error");
      setErrors({ form: msg });
    } finally {
      setSubmitting(false);
      setUploadStatusText("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
          <MessageSquareWarning className="w-5 h-5 text-amber-700 shrink-0" />
          <span>Catatan Revisi dari Pihak Kelurahan</span>
        </div>
        <p className="text-xs sm:text-sm text-amber-950 leading-relaxed bg-white/80 rounded-xl p-3.5 border border-amber-200">
          {proposal.catatanAdmin ||
            "Silakan periksa kembali rincian usulan dan perjelas foto kondisi lokasi sebelum dikirim ulang."}
        </p>
        <div className="text-[11px] font-semibold text-amber-800">
          Nomor Register tetap sama:{" "}
          <span className="font-mono font-bold bg-amber-200/70 px-2 py-0.5 rounded">
            {proposal.nomorRegister}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Perbaiki Data &amp; Foto Lokasi Usulan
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
          <DraftStatusBanner
            savedAt={draftSavedAt}
            restored={draftRestored}
            restoredLabel="Draf perbaikan dipulihkan"
            savedLabel="Perubahan tersimpan otomatis"
            photoCount={(replaceFotoFile ? 1 : 0) + additionalPhotos.length}
            resetButtonLabel="Reset Perubahan"
            disabled={submitting}
            onReset={handleResetRevisionDraft}
          />

          {errors.form && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errors.form}
            </div>
          )}

          <Input
            id="rev-judul"
            label="Permasalahan / Judul Usulan *"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            error={errors.judul}
            disabled={submitting}
            required
          />

          <Select
            id="rev-kategori"
            label="Kategori Pembangunan *"
            value={kategori}
            onChange={(e) => setKategori(e.target.value)}
            error={errors.kategori}
            disabled={submitting}
            required
          >
            {PROPOSAL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>

          <Input
            id="rev-alamat"
            label="Alamat Lengkap Lokasi Usulan *"
            value={alamatLokasi}
            onChange={(e) => setAlamatLokasi(e.target.value)}
            error={errors.alamatLokasi}
            disabled={submitting}
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              id="rev-volume"
              label="Volume / Satuan *"
              value={volumeSatuan}
              onChange={(e) => setVolumeSatuan(e.target.value)}
              error={errors.volumeSatuan}
              disabled={submitting}
              required
            />

            <Input
              id="rev-dimensi"
              label="Dimensi Pekerjaan *"
              value={dimensi}
              onChange={(e) => setDimensi(e.target.value)}
              error={errors.dimensi}
              disabled={submitting}
              required
            />
          </div>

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
              disabled={submitting}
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

          {/* Foto Sebelumnya */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Foto Lokasi Terunggah Sebelumnya
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Foto lama yang diganti atau dihapus akan langsung dihapus
                  permanen dari sistem dan Cloudinary saat revisi dikirim.
                </p>
              </div>
              {extraExistingPhotos.length > 0 && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    setRemovedPhotoIds((prev) => [
                      ...prev,
                      ...extraExistingPhotos.map((p) => p.id),
                    ])
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Semua Foto Tambahan Lama</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {primaryPhoto && (
                <div
                  className={`rounded-xl bg-white border overflow-hidden transition ${
                    replaceFotoFile
                      ? "border-rose-300 opacity-60"
                      : "border-slate-200"
                  }`}
                >
                  <div className="relative">
                    <img
                      src={getOptimizedPhotoUrl(primaryPhoto.secureUrl, 480)}
                      alt={primaryPhoto.fileName}
                      className="w-full h-32 object-cover"
                    />
                    {replaceFotoFile && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold">
                        Akan Ditimpa &amp; Dihapus
                      </span>
                    )}
                  </div>
                  <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`truncate font-semibold ${
                        replaceFotoFile
                          ? "line-through text-rose-700"
                          : "text-gov-900"
                      }`}
                    >
                      Utama: {primaryPhoto.fileName}
                    </span>
                    <a
                      href={primaryPhoto.secureUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-gov-800 hover:text-gov-950 shrink-0"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              )}

              {extraExistingPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="rounded-xl bg-white border border-slate-200 overflow-hidden"
                >
                  <img
                    src={getOptimizedPhotoUrl(photo.secureUrl, 480)}
                    alt={photo.fileName}
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-slate-800">
                      {photo.fileName}
                    </span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() =>
                        setRemovedPhotoIds((prev) => [...prev, photo.id])
                      }
                      className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0 disabled:opacity-40"
                      aria-label={`Hapus foto ${photo.fileName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Area Ganti / Tambah Foto dengan Preview */}
          <div className="rounded-2xl border border-amber-300 bg-amber-50/40 p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-100/80 border border-amber-300 text-amber-950 text-xs leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p>
                Anda dapat mengganti Foto Lokasi Utama atau menambahkan foto
                sudut baru jika diminta pada catatan revisi Kelurahan.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                {primaryPhoto
                  ? "Ganti Foto Lokasi Utama (Opsional)"
                  : "Unggah Foto Lokasi Utama (Wajib)"}
              </label>

              {replacePreviewUrl && replaceFotoFile ? (
                <div className="rounded-2xl border-2 border-emerald-500/60 bg-white overflow-hidden shadow-sm">
                  <div className="relative">
                    <img
                      src={replacePreviewUrl}
                      alt={replaceFotoFile.name}
                      className="w-full max-h-60 object-contain mx-auto bg-slate-100"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Foto Pengganti Siap Dikirim
                    </span>
                  </div>
                  <div className="p-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate max-w-[240px]">
                        {replaceFotoFile.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatFileSize(replaceFotoFile.size)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Ganti</span>
                        <input
                          ref={replaceFotoRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          disabled={submitting}
                          onChange={handleReplaceFotoChange}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          setReplaceFotoFile(null);
                          if (replaceFotoRef.current) replaceFotoRef.current.value = "";
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Batal</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center w-full min-h-[104px] p-4 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer bg-white hover:bg-emerald-50/60 hover:border-emerald-600 transition">
                  <div className="flex items-center gap-2 text-slate-800 font-semibold text-xs sm:text-sm text-center">
                    <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Pilih Foto Lokasi Pengganti</span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 text-center">
                    Format: JPG, PNG, atau WebP (Maks. 8 MB)
                  </span>
                  <input
                    ref={replaceFotoRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    disabled={submitting}
                    onChange={handleReplaceFotoChange}
                  />
                </label>
              )}

              {errors.foto && (
                <p className="text-xs text-rose-600 font-semibold mt-1">
                  {errors.foto}
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-amber-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800">
                  Tambah Foto Dokumentasi Lain (Opsional)
                </span>
                <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold cursor-pointer transition">
                  <FilePlus2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Tambah Foto Baru</span>
                  <input
                    ref={additionalPhotosRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    disabled={submitting}
                    onChange={handleAdditionalPhotosChange}
                  />
                </label>
              </div>

              {additionalPhotos.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {additionalPhotos.map((file, idx) => (
                    <div
                      key={`${file.name}-${idx}`}
                      className="rounded-xl bg-emerald-50 border border-emerald-200 overflow-hidden"
                    >
                      <img
                        src={additionalPreviewUrls[idx]}
                        alt={file.name}
                        className="w-full h-28 object-cover bg-slate-100"
                      />
                      <div className="p-2 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-emerald-900">
                          + {file.name}
                        </span>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() =>
                            setAdditionalPhotos((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer shrink-0"
                          aria-label={`Batal unggah ${file.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {submitting && uploadStatusText && (
            <div className="p-3 rounded-xl bg-gov-50 border border-gov-100 text-xs font-semibold text-gov-900">
              {uploadStatusText}
            </div>
          )}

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
