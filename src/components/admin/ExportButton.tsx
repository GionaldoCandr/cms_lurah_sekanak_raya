"use client";

import React from "react";
import { Download, FileSpreadsheet } from "lucide-react";

interface ExportButtonProps {
  search?: string;
  status?: string;
  wilayah?: string;
}

export function ExportButton({ search, status, wilayah }: ExportButtonProps) {
  function buildUrl(format: "csv" | "xlsx") {
    const params = new URLSearchParams();
    params.set("format", format);
    if (search) params.set("search", search);
    if (status && status !== "ALL") params.set("status", status);
    if (wilayah && wilayah !== "ALL") params.set("wilayah", wilayah);
    return `/api/proposals/export?${params.toString()}`;
  }

  return (
    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 w-full md:w-auto">
      <a
        href={buildUrl("xlsx")}
        className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm w-full sm:w-auto transition"
      >
        <FileSpreadsheet className="w-4 h-4 shrink-0" />
        <span>Export Excel (.xlsx)</span>
      </a>
      <a
        href={buildUrl("csv")}
        className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-xs sm:text-sm font-semibold shadow-sm w-full sm:w-auto transition"
      >
        <Download className="w-4 h-4 text-amber-400 shrink-0" />
        <span>Export CSV</span>
      </a>
    </div>
  );
}
