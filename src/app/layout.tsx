import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Portal Resmi & E-Musrenbang Kelurahan Sekanak Raya",
  description:
    "Sistem Informasi Profil Kelurahan & Pengajuan Usulan Musrenbang Online Kelurahan Sekanak Raya, Kecamatan Belakang Padang, Kota Batam.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="bg-slate-50 text-slate-800 font-sans antialiased selection:bg-gov-800 selection:text-white min-h-screen flex flex-col">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
