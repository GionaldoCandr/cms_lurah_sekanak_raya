"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { loginSchema } from "@/lib/validations/auth.schema";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    const parsed = loginSchema.safeParse({ username, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Periksa kembali data login Anda.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Login gagal. Periksa username dan password Anda.");
        return;
      }

      showToast(
        `Selamat datang, ${data.user?.namaKetua || data.user?.username}!`,
        "success"
      );
      router.push(data.redirectTo || "/portal");
      router.refresh();
    } catch {
      setErrorMsg("Tidak dapat terhubung ke server. Silakan coba beberapa saat lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gov-950 via-gov-900 to-gov-800 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="w-full max-w-md relative z-10 space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Halaman Publik</span>
        </Link>

        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden fade-in">
          <div className="bg-gov-900 p-6 text-white flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
              <img
                src="/images/logo-batam.jpeg"
                alt="Logo Pemerintah Kota Batam"
                className="w-full h-full object-contain rounded"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Lock className="w-3.5 h-3.5" />
                <span>Login Portal E-Musrenbang</span>
              </div>
              <h1 className="font-extrabold text-lg leading-tight mt-0.5">
                Kelurahan Sekanak Raya
              </h1>
              <p className="text-xs text-slate-300">
                Masuk sebagai Admin Kelurahan atau Pengurus RT/RW
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <Input
              id="login-username"
              label="Username Akun (Admin / RT / RW)"
              type="text"
              autoComplete="username"
              placeholder="Masukkan username yang diberikan Admin Kelurahan..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
              >
                Kata Sandi / Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 pr-11 rounded-xl border border-slate-300 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gov-800/30 focus:border-gov-800 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              className="w-full py-3"
            >
              Masuk ke Sistem
            </Button>

            <div className="pt-3 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Sistem mengarahkan otomatis ke <strong>Portal RT/RW</strong> atau{" "}
                <strong>Dashboard Admin Kelurahan</strong> sesuai hak akses akun
                Anda. Hubungi Kantor Lurah jika lupa kata sandi.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
