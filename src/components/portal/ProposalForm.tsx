"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FilePlus2,
  FileUp,
  Image as ImageIcon,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { PROPOSAL_CATEGORIES } from "@/lib/constants";
import {
  isAllowedPhotoFile,
  uploadPhotoToCloudinary,
} from "@/lib/client-image-upload";
import { getAjukanDraftKey } from "@/lib/draft-storage";
import { useProposalDraftCache } from "@/lib/use-proposal-draft-cache";
import { formatFileSize } from "@/lib/format";
import { proposalFieldsSchema } from "@/lib/validations/proposal.schema";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";
import { DraftStatusBanner } from "./DraftStatusBanner";

interface ProposalFormProps {
  userId?: string;
}

export function ProposalForm({ userId = "guest" }: ProposalFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const draftKey = getAjukanDraftKey(userId);

  const fotoInputRef = useRef<HTMLInputElement>(null);
  const extraInputRef = useRef<HTMLInputElement>(null);

  const [judul, setJudul] = useState("");
  const [kategori, setKategori] = useState<string>(PROPOSAL_CATEGORIES[0]);
  const [alamatLokasi, setAlamatLokasi] = useState("");
  const [volumeSatuan, setVolumeSatuan] = useState("");
  const [dimensi, setDimensi] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [extraPhotoFiles, setExtraPhotoFiles] = useState<File[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStatusText, setUploadStatusText] = useState<string>("");
  const [submittedResult, setSubmittedResult] = useState<{
    nomorRegister: string;
    judul: string;
  } | null>(null);

  const { draftSavedAt, draftRestored, clearDraft } = useProposalDraftCache({
    draftKey,
    currentText: {
      judul,
      kategori,
      alamatLokasi,
      volumeSatuan,
      dimensi,
      deskripsi,
    },
    baselineText: {
      judul: "",
      kategori: PROPOSAL_CATEGORIES[0],
      alamatLokasi: "",
      volumeSatuan: "",
      dimensi: "",
      deskripsi: "",
    },
    primaryPhoto: fotoFile,
    extraPhotos: extraPhotoFiles,
    restoredToastMessage:
      "Draf pengajuan sebelumnya otomatis dipulihkan dari cache browser.",
    onRestoreText: (restored) => {
      setJudul(restored.judul);
      setKategori(restored.kategori);
      setAlamatLokasi(restored.alamatLokasi);
      setVolumeSatuan(restored.volumeSatuan);
      setDimensi(restored.dimensi);
      setDeskripsi(restored.deskripsi);
    },
    onRestoreFiles: (primary, extras) => {
      if (primary) setFotoFile(primary);
      if (extras.length > 0) setExtraPhotoFiles(extras);
    },
    onNotifyInfo: (msg) => showToast(msg, "info"),
  });

  async function handleResetDraft() {
    setJudul("");
    setKategori(PROPOSAL_CATEGORIES[0]);
    setAlamatLokasi("");
    setVolumeSatuan("");
    setDimensi("");
    setDeskripsi("");
    setFotoFile(null);
    setExtraPhotoFiles([]);
    setErrors({});
    if (fotoInputRef.current) fotoInputRef.current.value = "";
    if (extraInputRef.current) extraInputRef.current.value = "";
    await clearDraft();
    showToast("Draf formulir berhasil dibersihkan.", "info");
  }

  const primaryPreviewUrl = useMemo(
    () => (fotoFile ? URL.createObjectURL(fotoFile) : null),
    [fotoFile]
  );

  useEffect(() => {
    return () => {
      if (primaryPreviewUrl) URL.revokeObjectURL(primaryPreviewUrl);
    };
  }, [primaryPreviewUrl]);

  const extraPreviewUrls = useMemo(
    () => extraPhotoFiles.map((f) => URL.createObjectURL(f)),
    [extraPhotoFiles]
  );

  useEffect(() => {
    return () => {
      extraPreviewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [extraPreviewUrls]);

  function handleFotoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) return;

    const check = isAllowedPhotoFile(file);
    if (!check.valid) {
      setErrors((prev) => ({ ...prev, foto: check.error }));
      e.target.value = "";
      return;
    }
    setErrors((prev) => ({ ...prev, foto: "" }));
    setFotoFile(file);
  }

  function clearPrimaryFoto() {
    setFotoFile(null);
    if (fotoInputRef.current) fotoInputRef.current.value = "";
  }

  function handleExtraPhotosChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedList = Array.from(e.target.files || []);
    if (selectedList.length === 0) return;

    const validToAdd: File[] = [];
    for (const file of selectedList) {
      if (extraPhotoFiles.length + validToAdd.length >= 4) {
        showToast("Maksimal 4 foto dokumentasi tambahan.", "error");
        break;
      }
      const check = isAllowedPhotoFile(file);
      if (!check.valid) {
        showToast(`"${file.name}": ${check.error}`, "error");
        continue;
      }
      validToAdd.push(file);
    }

    if (validToAdd.length > 0) {
      setExtraPhotoFiles((prev) => [...prev, ...validToAdd]);
    }
    e.target.value = "";
  }

  function removeExtraPhoto(index: number) {
    setExtraPhotoFiles((prev) => prev.filter((_, idx) => idx !== index));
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

    if (!fotoFile) {
      nextErrors.foto =
        "Wajib melampirkan minimal 1 Foto Lokasi Usulan (JPG/PNG/WebP).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast(
        "Lengkapi seluruh data formulir dan lampirkan Foto Lokasi Usulan!",
        "error"
      );
      return;
    }

    setSubmitting(true);
    setUploadProgress(0);

    try {
      setUploadStatusText("Mengunggah Foto Lokasi Utama ke Cloudinary...");
      const primaryPhoto = await uploadPhotoToCloudinary(fotoFile!, {
        judul: parsed.data!.judul,
        roleLabel: "utama",
        onProgress: (pct) => setUploadProgress(pct),
      });

      const extraPhotos = [];
      for (let i = 0; i < extraPhotoFiles.length; i++) {
        setUploadStatusText(
          `Mengunggah foto tambahan (${i + 1}/${extraPhotoFiles.length})...`
        );
        const uploaded = await uploadPhotoToCloudinary(extraPhotoFiles[i], {
          judul: parsed.data!.judul,
          roleLabel: "tambahan",
        });
        extraPhotos.push(uploaded);
      }

      setUploadStatusText("Menyimpan data & menerbitkan Nomor Register...");
      const res = await fetch("/api/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          judul: parsed.data!.judul,
          kategori: parsed.data!.kategori,
          alamatLokasi: parsed.data!.alamatLokasi,
          volumeSatuan: parsed.data!.volumeSatuan,
          dimensi: parsed.data!.dimensi,
          deskripsi: parsed.data!.deskripsi,
          primaryPhoto,
          extraPhotos,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal mengirim usulan.", "error");
        setErrors({ form: data.error || "Gagal menyimpan data usulan." });
        return;
      }

      const nomorRegister = data.proposal?.nomorRegister || "-";
      setSubmittedResult({
        nomorRegister,
        judul: parsed.data!.judul,
      });

      showToast(
        `Usulan berhasil dikirim & teregister dengan Nomor: ${nomorRegister}`,
        "success"
      );

      setJudul("");
      setKategori(PROPOSAL_CATEGORIES[0]);
      setAlamatLokasi("");
      setVolumeSatuan("");
      setDimensi("");
      setDeskripsi("");
      setFotoFile(null);
      setExtraPhotoFiles([]);
      if (fotoInputRef.current) fotoInputRef.current.value = "";
      if (extraInputRef.current) extraInputRef.current.value = "";
      await clearDraft();

      router.refresh();
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Terjadi gangguan saat mengunggah foto atau mengirim usulan.";
      showToast(msg, "error");
      setErrors({ form: msg });
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
      setUploadStatusText("");
    }
  }

  return (
    <div className="space-y-6">
      {submittedResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 fade-in">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Usulan Berhasil Teregister Otomatis
              </div>
              <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                Nomor Register:{" "}
                <span className="font-mono text-emerald-700">
                  {submittedResult.nomorRegister}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Usulan &ldquo;{submittedResult.judul}&rdquo; telah masuk langsung
                ke dashboard Kantor Kelurahan Sekanak Raya untuk diverifikasi.
              </p>
            </div>
          </div>

          <Link
            href="/portal"
            className="inline-flex items-center justify-center min-h-[42px] px-4 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold shrink-0 w-full sm:w-auto transition"
          >
            Lihat Riwayat Usulan
          </Link>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <FileUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Formulir Kirim &amp; Register Usulan Musrenbang
            </h2>
            <p className="text-xs text-slate-500">
              Mengacu Template Daftar Usulan Musrenbang Kelurahan Sekanak Raya
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          <DraftStatusBanner
            savedAt={draftSavedAt}
            restored={draftRestored}
            restoredLabel="Draf sebelumnya dipulihkan"
            savedLabel="Draf tersimpan otomatis"
            photoCount={(fotoFile ? 1 : 0) + extraPhotoFiles.length}
            resetButtonLabel="Hapus Draf"
            disabled={submitting}
            onReset={handleResetDraft}
          />

          {errors.form && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errors.form}
            </div>
          )}

          <Input
            id="judul"
            label="Permasalahan / Judul Usulan *"
            placeholder="Contoh: Semenisasi & Perbaikan Pelantar Jalan Gang Melati"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            error={errors.judul}
            disabled={submitting}
            required
          />

          <Select
            id="kategori"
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
            id="alamatLokasi"
            label="Alamat Lengkap Lokasi Usulan *"
            placeholder="Contoh: Gg. Melati RT.01 / RW.01 Kel. Sekanak Raya"
            value={alamatLokasi}
            onChange={(e) => setAlamatLokasi(e.target.value)}
            hint="Cantumkan nama jalan, gang, atau titik lokasi RT/RW secara jelas."
            error={errors.alamatLokasi}
            disabled={submitting}
            required
          />

          {/* Volume/Satuan dan Dimensi dipisahkan tepat di bawah Alamat */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              id="volumeSatuan"
              label="Volume / Satuan *"
              placeholder="Contoh: 140 Meter / 8 Titik / 1 Unit"
              value={volumeSatuan}
              onChange={(e) => setVolumeSatuan(e.target.value)}
              error={errors.volumeSatuan}
              disabled={submitting}
              required
            />

            <Input
              id="dimensi"
              label="Dimensi Pekerjaan *"
              placeholder="Contoh: Panjang 140m x Lebar 2.5m"
              value={dimensi}
              onChange={(e) => setDimensi(e.target.value)}
              error={errors.dimensi}
              disabled={submitting}
              required
            />
          </div>

          {/* Area Wajib Foto Lokasi dengan Instant Preview */}
          <div className="rounded-2xl border border-amber-300 bg-amber-50/40 p-4 sm:p-5 space-y-4">
            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900">
                Foto Lokasi Usulan (WAJIB){" "}
                <span className="text-rose-600">*</span>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-100/80 border border-amber-300 text-amber-950 text-xs leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p>
                  <strong>PENTING:</strong> Wajib melampirkan minimal 1 foto
                  kondisi lokasi lapangan secara jelas (JPG/PNG/WebP). Foto yang
                  dipilih akan langsung tampil di bawah ini sebelum dikirim.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                Foto Utama Kondisi Lokasi Lapangan{" "}
                <span className="text-rose-600">*</span>
              </label>

              {primaryPreviewUrl && fotoFile ? (
                <div className="rounded-2xl border-2 border-emerald-500/60 bg-white overflow-hidden shadow-sm">
                  <div className="relative bg-slate-900/5">
                    <img
                      src={primaryPreviewUrl}
                      alt={fotoFile.name}
                      className="w-full max-h-64 object-contain mx-auto bg-slate-100"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Foto Utama Siap Dikirim
                    </span>
                  </div>
                  <div className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate max-w-[260px]">
                        {fotoFile.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Ukuran: {formatFileSize(fotoFile.size)} (akan
                        dikompresi otomatis saat kirim)
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer transition">
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Ganti Foto</span>
                        <input
                          ref={fotoInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          disabled={submitting}
                          onChange={handleFotoFileChange}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={clearPrimaryFoto}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer disabled:opacity-40 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <label
                  className={`flex flex-col items-center justify-center w-full min-h-[118px] p-4 border-2 border-dashed rounded-xl cursor-pointer transition ${
                    errors.foto
                      ? "border-rose-400 bg-rose-50/70"
                      : "border-slate-300 bg-white hover:bg-emerald-50/60 hover:border-emerald-600"
                  }`}
                >
                  <div className="flex items-center gap-2 text-slate-800 font-semibold text-xs sm:text-sm text-center">
                    <ImageIcon className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>Ambil / Pilih Foto Lokasi Usulan (Wajib)</span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 text-center">
                    Format: JPG, PNG, atau WebP (Maks. 8 MB)
                  </span>
                  <input
                    ref={fotoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    disabled={submitting}
                    onChange={handleFotoFileChange}
                  />
                </label>
              )}

              {errors.foto && (
                <p className="text-xs text-rose-600 font-semibold mt-1.5">
                  {errors.foto}
                </p>
              )}
            </div>

            {/* Foto Tambahan Opsional dengan Thumbnail Preview Grid */}
            <div className="pt-2 border-t border-amber-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Foto Sudut Lokasi Tambahan (Opsional, maks. 4 foto)
                </span>
                <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-gov-900 cursor-pointer transition">
                  <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tambah Foto Lain</span>
                  <input
                    ref={extraInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    disabled={submitting}
                    onChange={handleExtraPhotosChange}
                  />
                </label>
              </div>

              {extraPhotoFiles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {extraPhotoFiles.map((file, idx) => (
                    <div
                      key={`${file.name}-${idx}`}
                      className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs"
                    >
                      <img
                        src={extraPreviewUrls[idx]}
                        alt={file.name}
                        className="w-full h-32 object-cover bg-slate-100"
                      />
                      <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-slate-800">
                            {file.name}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {formatFileSize(file.size)}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => removeExtraPhoto(idx)}
                          className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg cursor-pointer shrink-0 disabled:opacity-40"
                          aria-label={`Hapus ${file.name}`}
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

          <div>
            <label
              htmlFor="deskripsi"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Deskripsi Permasalahan &amp; Tingkat Urgensi *
            </label>
            <textarea
              id="deskripsi"
              rows={3}
              placeholder="Jelaskan kondisi eksisting di lapangan, jumlah KK/warga terdampak, serta alasan prioritas usulan..."
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              disabled={submitting}
              required
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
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

          {submitting && uploadStatusText && (
            <div className="p-3.5 rounded-xl bg-gov-50 border border-gov-100 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-gov-900">
                <span>{uploadStatusText}</span>
                {uploadProgress > 0 && <span>{uploadProgress}%</span>}
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-200"
                  style={{ width: `${Math.max(15, uploadProgress)}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <Link
              href="/portal"
              className="inline-flex items-center justify-center min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 w-full sm:w-auto transition"
            >
              Kembali ke Riwayat
            </Link>
            <Button
              type="submit"
              variant="emerald"
              loading={submitting}
              className="min-h-[42px] w-full sm:w-auto"
            >
              <Send className="w-4 h-4" />
              <span>Kirim &amp; Register Usulan Sekarang</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
