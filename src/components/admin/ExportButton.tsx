"use client";

import React, { useState } from "react";
import { Download, FileSpreadsheet, FolderArchive, Loader2 } from "lucide-react";
import {
  downloadProposalZipClientSide,
  type ZipExportProgress,
} from "@/lib/client-zip-export";
import { useToast } from "@/components/ui/Toast";

interface ExportButtonProps {
  search?: string;
  wilayah?: string;
  tahun?: string;
  dateFrom?: string;
  dateTo?: string;
  availableYears?: number[];
  showYearSelector?: boolean;
}

export function ExportButton({
  search,
  wilayah,
  tahun,
  dateFrom,
  dateTo,
  availableYears,
  showYearSelector = false,
}: ExportButtonProps) {
  const { showToast } = useToast();
  const defaultYear = String(
    availableYears?.[0] ?? new Date().getFullYear()
  );
  const [selectedYear, setSelectedYear] = useState(tahun ?? defaultYear);
  const [zipProgress, setZipProgress] = useState<ZipExportProgress | null>(null);

  const effectiveYear = showYearSelector ? selectedYear : tahun ?? defaultYear;

  function buildParams() {
    const params = new URLSearchParams();
    if (effectiveYear) params.set("tahun", effectiveYear);
    if (search) params.set("search", search);
    if (wilayah && wilayah !== "ALL") params.set("wilayah", wilayah);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    return params;
  }

  function buildUrl(format: "xlsx" | "csv") {
    const params = buildParams();
    params.set("format", format);
    return `/api/proposals/export?${params.toString()}`;
  }

  async function handleClientZipDownload() {
    if (zipProgress) return;
    setZipProgress({ percent: 2, label: "Memulai..." });
    try {
      const result = await downloadProposalZipClientSide(
        buildParams(),
        (progress) => setZipProgress(progress)
      );
      showToast(
        `Paket ZIP berhasil diunduh (${result.totalProposals} usulan, ${result.totalPhotos} foto).`,
        "success"
      );
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Gagal mengunduh paket ZIP usulan.";
      showToast(msg, "error");
    } finally {
      setZipProgress(null);
    }
  }

  const yearsList =
    availableYears && availableYears.length > 0
      ? availableYears
      : [new Date().getFullYear()];

  return (
    <div className="flex flex-col items-stretch md:items-end gap-2 w-full md:w-auto">
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full md:w-auto">
        {showYearSelector && (
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            disabled={Boolean(zipProgress)}
            aria-label="Pilih Tahun Periode Export"
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-bold text-gov-900 focus:outline-none focus:ring-2 focus:ring-gov-800/30"
          >
            {yearsList.map((yr) => (
              <option key={yr} value={String(yr)}>
                Tahun {yr}
              </option>
            ))}
            <option value="ALL">Semua Tahun</option>
          </select>
        )}

        <button
          type="button"
          onClick={handleClientZipDownload}
          disabled={Boolean(zipProgress)}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-sm w-full sm:w-auto cursor-pointer disabled:cursor-not-allowed transition"
          title="Unduh Excel + seluruh foto lampiran (dirakit langsung di browser, bebas batas ukuran server)"
        >
          {zipProgress ? (
            <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
          ) : (
            <FolderArchive className="w-4 h-4 shrink-0" />
          )}
          <span>
            {zipProgress
              ? `Menyiapkan ZIP (${zipProgress.percent}%)`
              : "Export Paket Lengkap (.zip)"}
          </span>
        </button>

        <a
          href={buildUrl("xlsx")}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs sm:text-sm font-semibold shadow-sm w-full sm:w-auto transition"
          title="Unduh file Excel dengan gambar foto utama tertanam (maks. 150 baris)"
        >
          <FileSpreadsheet className="w-4 h-4 text-amber-400 shrink-0" />
          <span>Export Excel (.xlsx)</span>
        </a>

        <a
          href={buildUrl("csv")}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs sm:text-sm font-semibold shadow-sm w-full sm:w-auto transition"
        >
          <Download className="w-4 h-4 text-slate-500 shrink-0" />
          <span>CSV</span>
        </a>
      </div>

      {zipProgress && (
        <div className="w-full md:w-80 bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-900">
            <span className="truncate">{zipProgress.label}</span>
            <span>{zipProgress.percent}%</span>
          </div>
          <div className="w-full h-1.5 bg-emerald-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${zipProgress.percent}%` }}
            />
          </div>
        </div>
      )}

      <span className="text-[11px] text-slate-500">
        * Hanya mengekspor usulan <strong className="text-emerald-700">Diterima</strong>{" "}
        ({effectiveYear === "ALL" ? "Semua Tahun" : `Periode ${effectiveYear}`}).
      </span>
    </div>
  );
}
