"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FilePlus2,
  FileUp,
  Image as ImageIcon,
  Paperclip,
  Send,
  Trash2,
} from "lucide-react";
import { PROPOSAL_CATEGORIES } from "@/lib/constants";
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

export function ProposalForm() {
  const router = useRouter();
  const { showToast } = useToast();

  const proposalInputRef = useRef<HTMLInputElement>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const extraInputRef = useRef<HTMLInputElement>(null);

  const [judul, setJudul] = useState("");
  const [kategori, setKategori] = useState<string>(PROPOSAL_CATEGORIES[0]);
  const [lokasi, setLokasi] = useState("");
  const [estimasiAnggaran, setEstimasiAnggaran] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [proposalFile, setProposalFile] = useState<File | null>(null);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    nomorRegister: string;
    judul: string;
  } | null>(null);

  function handleProposalFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setProposalFile(null);
      return;
    }
    if (!hasAllowedExt(file.name, ALLOWED_PROPOSAL_EXT)) {
      setErrors((prev) => ({
        ...prev,
        file: "Format berkas harus PDF, Word (DOC/DOCX), Excel (XLS/XLSX), JPG, atau PNG.",
      }));
      e.target.value = "";
      setProposalFile(null);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        file: "Ukuran berkas usulan maksimal 5 MB.",
      }));
      e.target.value = "";
      setProposalFile(null);
      return;
    }
    setErrors((prev) => ({ ...prev, file: "" }));
    setProposalFile(file);
  }

  function handleFotoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setFotoFile(null);
      return;
    }
    if (!hasAllowedExt(file.name, ALLOWED_IMAGE_EXT)) {
      setErrors((prev) => ({
        ...prev,
        foto: "Format foto bukti kondisi lokasi harus JPG atau PNG.",
      }));
      e.target.value = "";
      setFotoFile(null);
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        foto: "Ukuran foto lokasi maksimal 5 MB.",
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
      if (!hasAllowedExt(file.name, ALLOWED_PROPOSAL_EXT)) {
        showToast(
          `File "${file.name}" ditolak. Gunakan PDF, Word, Excel, JPG, atau PNG.`,
          "error"
        );
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        showToast(`File "${file.name}" melebihi batas maksimal 5 MB.`, "error");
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

    if (!proposalFile) {
      nextErrors.file =
        "Wajib memilih file usulan/proposal (Excel/PDF/Word/Gambar, maks. 5 MB).";
    }

    if (!fotoFile) {
      nextErrors.foto =
        "Wajib melampirkan minimal 1 foto bukti kondisi lokasi lapangan (JPG/PNG, maks. 5 MB).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      showToast(
        "Lengkapi seluruh data serta wajib lampirkan file usulan dan foto lokasi!",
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
      if (proposalFile) formData.append("file", proposalFile);
      if (fotoFile) formData.append("foto", fotoFile);
      for (const extra of extraFiles) {
        formData.append("additionalFiles", extra);
      }

      const res = await fetch("/api/proposals", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal mengirim usulan.", "error");
        setErrors({ form: data.error || "Gagal menyimpan berkas usulan." });
        return;
      }

      const nomorRegister = data.proposal?.nomorRegister || "-";
      setSubmittedResult({
        nomorRegister,
        judul: parsed.data!.judul,
      });

      showToast(
        `Berkas berhasil dikirim & teregister dengan Nomor: ${nomorRegister}`,
        "success"
      );

      setJudul("");
      setLokasi("");
      setEstimasiAnggaran("");
      setDeskripsi("");
      setProposalFile(null);
      setFotoFile(null);
      setExtraFiles([]);
      if (proposalInputRef.current) proposalInputRef.current.value = "";
      if (fotoInputRef.current) fotoInputRef.current.value = "";
      if (extraInputRef.current) extraInputRef.current.value = "";

      router.refresh();
    } catch {
      showToast("Terjadi gangguan jaringan saat mengunggah berkas.", "error");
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
            <FileUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Formulir Kirim & Register Usulan Musrenbang
            </h2>
            <p className="text-xs text-slate-500">
              Lengkapi rincian usulan sesuai hasil musyawarah warga RT/RW
              (mengacu Template Usulan Kelurahan Sekanak Raya)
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
              id="estimasiAnggaran"
              label="Estimasi Anggaran (Rp) *"
              type="number"
              min={100000}
              step={50000}
              placeholder="Contoh: 45000000"
              value={estimasiAnggaran}
              onChange={(e) => setEstimasiAnggaran(e.target.value)}
              error={errors.estimasiAnggaran}
              required
            />
          </div>

          <Input
            id="lokasi"
            label="Alamat Lokasi, Volume & Dimensi Pekerjaan *"
            placeholder="Contoh: Gg. Melati RT.01 / RW.01 (Panjang 140m x Lebar 2.5m)"
            value={lokasi}
            onChange={(e) => setLokasi(e.target.value)}
            hint="Cantumkan nama jalan/pelantar beserta estimasi volume/dimensi pekerjaan."
            error={errors.lokasi}
            required
          />

          {/* Area Wajib Dokumentasi */}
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
                  usulan tidak dikembalikan (revisi) oleh pihak Kelurahan.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                  1. File Usulan / Proposal / RAB{" "}
                  <span className="text-rose-600">*</span>
                </label>
                <label
                  className={`flex flex-col items-center justify-center w-full min-h-[108px] p-4 border-2 border-dashed rounded-xl cursor-pointer transition ${
                    errors.file
                      ? "border-rose-400 bg-rose-50/70"
                      : "border-slate-300 bg-white hover:bg-gov-50 hover:border-gov-700"
                  }`}
                >
                  <div className="flex items-center gap-2 text-gov-800 font-semibold text-xs sm:text-sm text-center">
                    <Paperclip className="w-4 h-4 shrink-0" />
                    <span
                      className={
                        proposalFile
                          ? "text-emerald-700 font-bold truncate max-w-[220px]"
                          : ""
                      }
                    >
                      {proposalFile
                        ? proposalFile.name
                        : "Pilih File Usulan (Wajib)"}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 text-center">
                    Format: Excel (XLS/XLSX), PDF, Word (DOC/DOCX), JPG/PNG (Maks. 5 MB)
                  </span>
                  <input
                    ref={proposalInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={handleProposalFileChange}
                  />
                </label>
                {errors.file && (
                  <p className="text-xs text-rose-600 font-semibold mt-1.5">
                    {errors.file}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-800 mb-1.5">
                  2. Foto Bukti Kondisi Lokasi Lapangan{" "}
                  <span className="text-rose-600">*</span>
                </label>
                <label
                  className={`flex flex-col items-center justify-center w-full min-h-[108px] p-4 border-2 border-dashed rounded-xl cursor-pointer transition ${
                    errors.foto
                      ? "border-rose-400 bg-rose-50/70"
                      : "border-slate-300 bg-white hover:bg-emerald-50/60 hover:border-emerald-600"
                  }`}
                >
                  <div className="flex items-center gap-2 text-slate-800 font-semibold text-xs sm:text-sm text-center">
                    <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span
                      className={
                        fotoFile
                          ? "text-emerald-700 font-bold truncate max-w-[220px]"
                          : ""
                      }
                    >
                      {fotoFile
                        ? fotoFile.name
                        : "Unggah Foto Kondisi Lokasi (Wajib)"}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 text-center">
                    Format: JPG atau PNG (Maks. 5 MB)
                  </span>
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
            </div>

            {/* Lampiran Dokumentasi Tambahan (Multiple Files) */}
            <div className="pt-2 border-t border-amber-200/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Lampiran Pendukung Tambahan (Foto Tambahan / Berita Acara / RAB)
                </span>
                <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-xs font-bold text-gov-900 cursor-pointer transition">
                  <FilePlus2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tambah File Pendukung</span>
                  <input
                    ref={extraInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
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
              <span>Kirim &amp; Register Berkas Sekarang</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
