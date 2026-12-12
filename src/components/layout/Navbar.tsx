"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LogIn, LogOut, Menu, X } from "lucide-react";
import type { SessionPayload } from "@/lib/session-token";
import { useToast } from "@/components/ui/Toast";

interface NavbarProps {
  session: SessionPayload | null;
}

export function Navbar({ session }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/profil", label: "Profil Kelurahan" },
    { href: "/#alur-musrenbang", label: "Alur E-Musrenbang" },
  ];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast("Anda telah keluar dari sistem.", "info");
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const dashboardHref = session?.role === "ADMIN" ? "/admin" : "/portal";

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gov-900/5 border border-slate-200 p-1 flex items-center justify-center shadow-sm group-hover:scale-105 transition shrink-0">
            <img
              src="/images/logo-batam.jpeg"
              alt="Logo Pemerintah Kota Batam"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-extrabold text-gov-900 tracking-tight leading-none truncate">
                KELURAHAN SEKANAK RAYA
              </span>
              <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                E-Musrenbang
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
              Kec. Belakang Padang • Pemerintah Kota Batam
            </p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navLinks.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/profil"
                ? pathname.startsWith("/profil")
                : false;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`transition ${
                  isActive
                    ? "text-gov-900 font-bold"
                    : "hover:text-gov-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <>
              <Link
                href={dashboardHref}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gov-50 border border-gov-100 text-gov-900 text-xs font-bold hover:bg-gov-100 transition"
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-600" />
                <span>{session.username}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gov-900 hover:bg-gov-800 text-white text-sm font-semibold shadow-sm transition"
            >
              <LogIn className="w-4 h-4 text-amber-400" />
              <span>Login Portal</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 fade-in">
          <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 min-h-[42px] flex items-center rounded-xl hover:bg-slate-50"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            {session ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gov-900 text-white text-sm font-semibold"
                >
                  <LayoutDashboard className="w-4 h-4 text-amber-400" />
                  <span>Masuk Dashboard ({session.username})</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm font-semibold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar</span>
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gov-900 text-white text-sm font-semibold"
              >
                <LogIn className="w-4 h-4 text-amber-400" />
                <span>Login Portal E-Musrenbang</span>
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
