import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Info } from "lucide-react";
import { getCurrentSession } from "@/lib/auth";
import { ProposalForm } from "@/components/portal/ProposalForm";

export const dynamic = "force-dynamic";

export default async function AjukanUsulanPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (session.role !== "RT_RW") redirect("/admin");

  return (
    <div className="space-y-6 fade-in max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-gov-800 hover:text-gov-900 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Dashboard Portal</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Pengajuan Usulan Musrenbang Baru
          </h1>
          <p className="text-sm text-slate-500">
            Pengusul: <strong>{session.username}</strong> ({session.wilayah} —{" "}
            {session.namaKetua})
          </p>
        </div>
      </div>

      <div className="bg-gov-50 border border-gov-100 rounded-2xl p-4 flex items-start gap-3 text-xs sm:text-sm text-gov-900">
        <Info className="w-5 h-5 text-gov-800 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Wajib melampirkan <strong>foto dokumentasi kondisi lapangan</strong>{" "}
          (misalnya kondisi jalan, saluran, atau rumah warga berformat JPG atau
          PNG, maks. <strong>5 MB</strong>) agar verifikasi oleh Kasi PPKM &amp;
          Tim LPM Kelurahan Sekanak Raya berjalan cepat.
        </p>
      </div>

      <ProposalForm />
    </div>
  );
}
