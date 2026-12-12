import React from "react";
import { PROPOSAL_STATUS_META, type ProposalStatusType } from "@/lib/constants";

interface StatusBadgeProps {
  status: ProposalStatusType;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const label = PROPOSAL_STATUS_META[status]?.label ?? status;

  if (status === "DITERIMA") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
        {label}
      </span>
    );
  }

  if (status === "PERLU_REVISI") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
        {label}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      {label}
    </span>
  );
}
