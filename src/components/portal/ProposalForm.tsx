"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FilePlus2,
  Image as ImageIcon,
  Send,
  Trash2,
} from "lucide-react";
import { PROPOSAL_CATEGORIES } from "@/lib/constants";
import {
  compressImageIfLarge,
  MAX_TOTAL_UPLOAD_BYTES,
  safeParseJson,
} from "@/lib/image-client";
import { createProposalSchema } from "@/lib/validations/proposal.schema";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/Toast";

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_EXT = [".jpg", ".jpeg", ".png"];

function hasAllowedExt(filename: string, allowed: readonly string[]) {
  const lower = filename.toLowerCase();
  return allowed.some((ext) => lower.endsWith(ext));
}

export function ProposalForm() {
  const router = useRouter();
  const { showToast } = useToast();

  const fotoInputRef = useRef<HTMLInputElement>(null);
  const extraInputRef = useRef<HTMLInputElement>(null);

  const [judul, setJudul] = useState("");
  const [kategori, setKategori] = useState<string>(PROPOSAL_CATEGORIES[0]);
  const [lokasi, setLokasi] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoPreviewUrl, setFotoPreviewUrl] = useState<string | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    nomorRegister: string;
    judul: string;
  } | null>(null);

  useEffect(() => {
    if (!fotoFile) {
      setFotoPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(fotoFile);
    setFotoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [fotoFile]);

  function handleFotoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setFotoFile(null);
      return;
    }
    if (!hasAllowedExt(file.name, ALLOWED_IMAGE_EXT)) {
      setErrors((prev) => ({
        ...prev,
        foto: "Format foto dokumentasi kondisi lapangan harus JPG atau PNG.",
      }));
      e.target.value = "";
      setFotoFile(null);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        foto: "Ukuran foto dokumentasi maksimal 5 MB.",
      }));
      e.target.value = "";
      setFotoFile(null);
      return;
    }
    setErrors((prev) => ({ ...prev, foto: "" }));
    setFotoFile(file);
  }

  function handleExtraFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedList = Array.from(e.target.files || []);
    if (selectedList.length === 0) return;

    const validToAdd: File[] = [];
    for (const file of selectedList) {
      if (!hasAllowedExt(file.name, ALLOWED_IMAGE_EXT)) {
        showToast(
          `Foto "${file.name}" ditolak. Gunakan format JPG atau PNG.`,
          "error"
        );
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        showToast(`Foto "${file.name}" melebihi batas maksimal 5 MB.`, "error");
        continue;
      }
      validToAdd.push(file);
    }

    if (validToAdd.length > 0) {
      setExtraFiles((prev) => [...prev, ...validToAdd]);
    }
    e.target.value = "";
  }

  function removeExtraFile(index: number) {
    setExtraFiles((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    const parsed = createProposalSchema.safeParse({
      judul,
      kategori,
      lokasi,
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
        "Wajib melampirkan minimal 1 foto dokumentasi kondisi lapangan (JPG/PNG, maks. 5 MB).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast(
        "Lengkapi seluruh data serta wajib lampirkan foto dokumentasi kondisi lapangan!",
        "error"
      );
      return;
    }

    setSubmitting(true);
    try {
      const preparedFoto = fotoFile ? await compressImageIfLarge(fotoFile) : null;
      const preparedExtras = await Promise.all(
        extraFiles.map((extra) => compressImageIfLarge(extra))
      );

      const totalUploadSize =
        (preparedFoto?.size || 0) +
        preparedExtras.reduce((acc, file) => acc + file.size, 0);

      if (totalUploadSize > MAX_TOTAL_UPLOAD_BYTES) {
        const msg =
          "Total ukuran seluruh foto yang dipilih melebihi 4 MB. Kurangi foto tambahan atau gunakan foto dengan resolusi lebih kecil.";
        showToast(msg, "error");
        setErrors({ foto: msg });
        return;
      }

      const formData = new FormData();
      formData.append("judul", parsed.data!.judul);
      formData.append("kategori", parsed.data!.kategori);
      formData.append("lokasi", parsed.data!.lokasi);
      formData.append("deskripsi", parsed.data!.deskripsi);
      if (preparedFoto) formData.append("foto", preparedFoto);
      for (const extra of preparedExtras) {
        formData.append("additionalFiles", extra);
      }

      const res = await fetch("/api/proposals", {
        method: "POST",
        body: formData,
      });

      const data = await safeParseJson(res);
      if (!res.ok) {
        const errorMsg =
          res.status === 413
            ? "Ukuran foto terlalu besar untuk sekali kirim (maks. 4 MB total)."
            : (typeof data?.error === "string" && data.error) ||
              "Gagal mengirim usulan.";
        showToast(errorMsg, "error");
        setErrors({ form: errorMsg });
        return;
      }

      const createdProposal = data?.proposal as
        | { nomorRegister?: string }
        | undefined;
      const nomorRegister = createdProposal?.nomorRegister || "-";
      setSubmittedResult({
        nomorRegister,
        judul: parsed.data!.judul,
      });

      showToast(
        `Usulan berhasil dikirim & teregister dengan Nomor: ${nomorRegister}`,
        "success"
      );

      setJudul("");
      setLokasi("");
      setDeskripsi("");
      setFotoFile(null);
      setExtraFiles([]);
      if (fotoInputRef.current) fotoInputRef.current.value = "";
      if (extraInputRef.current) extraInputRef.current.value = "";

      router.refresh();
    } catch {
      showToast("Terjadi gangguan jaringan saat mengunggah foto.", "error");
    } finally {
      setSubmitting(false);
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
                Usulan &ldquo;{submittedResult.judul}&rdquo; telah masuk ke
                dashboard Kelurahan Sekanak Raya untuk diverifikasi.
              </p>
            </div>
          </div>

          <Link
            href="/portal"
            className="inline-flex items-center justify-center min-h-[42px] px-4 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs font-bold shrink-0 w-full sm:w-auto transition"
          >
            Lihat Riwayat Berkas
          </Link>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-50 px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Camera className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Formulir Kirim &amp; Register Usulan Musrenbang
            </h2>
            <p className="text-xs text-slate-500">
              Lengkapi rincian usulan dan unggah foto dokumentasi kondisi
              lapangan sesuai kondisi riil wilayah RT/RW
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          {errors.form && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {errors.form}
            </div>
          )}

          <Input
            id="judul"
            label="Judul Permasalahan / Rencana Pembangunan *"
            placeholder="Contoh: Semenisasi & Perbaikan Jalan Pelantar Gang Melati"
            value={judul}
            onChange={(e) => setJudul(e.target.value)}
            error={errors.judul}
            required
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Select
              id="kategori"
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
              id="lokasi"
              label="Alamat Lokasi, Volume & Dimensi Pekerjaan *"
              placeholder="Contoh: Gg. Melati RT.01 (Panjang 140m x Lebar 2.5m)"
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              error={errors.lokasi}
              required
            />
          </div>

          {/* Area Wajib Foto Dokumentasi Lapangan */}
          <div className="rounded-2xl border border-amber-300 bg-amber-50/40 p-4 sm:p-5 space-y-4">
            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-900">
                Unggah Foto Dokumentasi Kondisi Lapangan (PENTING / WAJIB){" "}
                <span className="text-rose-600">*</span>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-100/80 border border-amber-300 text-amber-950 text-xs leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p>
                  <strong>PENTING:</strong> Wajib melampirkan foto dokumentasi
                  kondisi lokasi lapangan (misalnya foto kondisi jalan, saluran
                  parit/drainase, rumah warga, atau fasilitas umum terkait) agar
                  usulan tidak dikembalikan (revisi) oleh pihak Kelurahan.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                Foto Dokumentasi Kondisi Lapangan (Utama){" "}
                <span className="text-rose-600">*</span>
              </label>
              <label
                className={`flex flex-col items-center justify-center w-full min-h-[124px] p-4 border-2 border-dashed rounded-xl cursor-pointer transition ${
                  errors.foto
                    ? "border-rose-400 bg-rose-50/70"
                    : "border-slate-300 bg-white hover:bg-emerald-50/60 hover:border-emerald-600"
                }`}
              >
                {fotoPreviewUrl ? (
                  <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md justify-center">
                    <img
                      src={fotoPreviewUrl}
                      alt="Pratinjau foto lokasi"
                      className="w-20 h-20 object-cover rounded-xl border border-slate-200 shrink-0"
                    />
                    <div className="text-center sm:text-left min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-emerald-700 truncate max-w-[240px]">
                        {fotoFile?.name}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Klik untuk mengganti foto kondisi lapangan
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-slate-800 font-semibold text-xs sm:text-sm text-center">
                      <ImageIcon className="w-5 h-5 text-emerald-600 shrink-0" />
                      <span>
                        Unggah Foto Kondisi Lapangan (Rumah / Jalan / Lokasi){" "}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 mt-1 text-center">
                      Format: JPG atau PNG (Maks. 5 MB)
                    </span>
                  </>
                )}
                <input
                  ref={fotoInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  className="hidden"
                  onChange={handleFotoFileChange}
                />
              </label>
              {errors.foto && (
                <p className="text-xs text-rose-600 font-semibold mt-1.5">
                  {errors.foto}
                </p>
              )}
            </div>

            {/* Foto Dokumentasi Tambahan (Multiple Photos) */}
            <div className="pt-2 border-t border-amber-200/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Foto Dokumentasi Tambahan (Sudut Lokasi Lainnya — Opsional)
                </span>
                <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-gov-900 cursor-pointer transition">
                  <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tambah Foto Lainnya</span>
                  <input
                    ref={extraInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png"
                    className="hidden"
                    onChange={handleExtraFilesChange}
                  />
                </label>
              </div>

              {extraFiles.length > 0 && (
                <div className="space-y-1.5">
                  {extraFiles.map((file, idx) => (
                    <div
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs"
                    >
                      <span className="truncate font-medium text-slate-800">
                        {file.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeExtraFile(idx)}
                        className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer shrink-0"
                        aria-label={`Hapus ${file.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
              placeholder="Jelaskan kondisi eksisting di lapangan, jumlah warga terdampak, serta urgensi pembangunan..."
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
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
