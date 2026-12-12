"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  FilePlus2,
  FolderCheck,
  Globe,
  LogOut,
  MapPin,
  Menu,
  X,
} from "lucide-react";
import type { SessionPayload } from "@/lib/session-token";
import { useToast } from "@/components/ui/Toast";

interface SidebarPortalProps {
  session: SessionPayload;
  children: React.ReactNode;
}

export function SidebarPortal({ session, children }: SidebarPortalProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { href: "/portal", label: "Riwayat & Status Berkas", icon: FolderCheck },
    { href: "/portal/ajukan", label: "Ajukan Usulan Baru", icon: FilePlus2 },
  ];

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    showToast("Berhasil keluar dari Portal RT/RW.", "info");
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-5 overflow-y-auto">
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-gov-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1 shrink-0">
              <img
                src="/images/logo-batam.jpeg"
                alt="Logo Kota Batam"
                className="w-full h-full object-contain rounded"
              />
            </div>
            <div>
              <div className="text-sm font-extrabold leading-tight">
                PORTAL RT / RW
              </div>
              <div className="text-[11px] text-emerald-300 font-medium">
                Kel. Sekanak Raya
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-gov-900 text-slate-200 hover:text-white cursor-pointer"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-gov-900/90 border border-gov-800 rounded-2xl p-4 space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <MapPin className="w-3.5 h-3.5" />
            <span>Pengusul Wilayah</span>
          </div>
          <div className="text-base font-extrabold text-white">
            {session.username}
          </div>
          <div className="text-xs text-slate-300">{session.wilayah}</div>
          <div className="text-xs text-emerald-300 font-medium pt-1 border-t border-gov-800">
            Ketua: {session.namaKetua}
          </div>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/portal"
                ? pathname === "/portal" || pathname.startsWith("/portal/revisi")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-3 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-slate-300 hover:bg-gov-900 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-6 border-t border-gov-800">
        <Link
          href="/"
          onClick={() => setDrawerOpen(false)}
          className="flex items-center gap-3 min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-gov-900 hover:text-white transition"
        >
          <Globe className="w-4 h-4 text-amber-400" />
          <span>Lihat Halaman Publik</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-rose-300 hover:bg-rose-950/60 hover:text-rose-200 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar dari Sistem</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Mobile / Tablet Topbar */}
      <div className="lg:hidden bg-gov-950 text-white px-4 py-2.5 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-white p-0.5 shrink-0">
            <img
              src="/images/logo-batam.jpeg"
              alt="Logo Batam"
              className="w-full h-full object-contain rounded"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-extrabold tracking-tight truncate">
              PORTAL {session.username}
            </div>
            <div className="text-[10px] text-emerald-300 truncate">
              E-Musrenbang Sekanak Raya
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-gov-800 hover:bg-gov-700 text-white cursor-pointer"
          aria-label="Buka Menu Portal"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile / Tablet Slide-Over Drawer Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Slide-Over Drawer (Mobile/Tablet) & Fixed Sidebar (Laptop/Desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-gov-950 text-white border-r border-gov-900 transform transition-transform duration-200 ease-out lg:translate-x-0 lg:z-30 ${
          drawerOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col lg:pl-72">
        <header className="hidden lg:flex bg-white border-b border-slate-200 px-8 py-4 items-center justify-between sticky top-0 z-20">
          <div>
            <h1 className="text-sm font-bold text-slate-900">
              Sistem E-Musrenbang Kelurahan Sekanak Raya
            </h1>
            <p className="text-xs text-slate-500">
              Kecamatan Belakang Padang, Pemerintah Kota Batam
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              Aktif: {session.username}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
