"use client";

import React from "react";
import { HardDrive, RotateCcw } from "lucide-react";
import { formatDraftClock } from "@/lib/draft-storage";

interface DraftStatusBannerProps {
  savedAt: number | null;
  restored: boolean;
  restoredLabel: string;
  savedLabel: string;
  photoCount?: number;
  resetButtonLabel: string;
  disabled?: boolean;
  onReset: () => void;
}

export function DraftStatusBanner({
  savedAt,
  restored,
  restoredLabel,
  savedLabel,
  photoCount = 0,
  resetButtonLabel,
  disabled = false,
  onReset,
}: DraftStatusBannerProps) {
  if (!savedAt) return null;

  return (
    <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2 text-emerald-900 font-medium">
        <HardDrive className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          {restored ? `${restoredLabel} • ` : `${savedLabel} • `}
          <strong>pukul {formatDraftClock(savedAt)}</strong>{" "}
          <span className="text-emerald-700">
            (aman meski halaman di-refresh
            {photoCount > 0 ? `, termasuk ${photoCount} foto` : ""})
          </span>
        </span>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onReset}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 font-semibold transition cursor-pointer disabled:opacity-40"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>{resetButtonLabel}</span>
      </button>
    </div>
  );
}
