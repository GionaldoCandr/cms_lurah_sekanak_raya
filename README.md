# Portal Resmi & Sistem E-Musrenbang — Kelurahan Sekanak Raya

Aplikasi web produksi multi-page berbasis **Next.js (App Router) + TypeScript + PostgreSQL + Prisma ORM** untuk Company Profile **Kelurahan Sekanak Raya, Kecamatan Belakang Padang, Pemerintah Kota Batam** dan Sistem **E-Musrenbang Online** (Single-VPS Ubuntu Ready).

## Fitur Utama

1. **Halaman Publik (`/` & `/profil`)**
   - Hero section dengan statistik usulan Musrenbang real-time dari database.
   - Sambutan Kepala Kelurahan & pengelola inovasi E-Musrenbang Kelurahan Sekanak Raya.
   - Halaman Profil Kelurahan (`/profil`): profil wilayah kepulauan, batas administratif, Visi & Misi, serta Bagan Struktur Organisasi responsif.
2. **Autentikasi Multi-Role (`/login`)**
   - Login berbasis `username` + `password` menggunakan JWT (`jose`) pada `HTTP-only Cookie`.
   - Redirect otomatis ke `/admin` (role `ADMIN`) atau `/portal` (role `RT_RW`).
3. **Portal Pengusul RT/RW (`/portal` & `/portal/ajukan`)**
   - Ringkasan status usulan wilayah dan riwayat berkas terkirim beserta Nomor Register (`REG-YYYY-NNN`), catatan admin kelurahan, serta unduh ulang berkas.
   - Formulir pengajuan usulan pembangunan baru beserta unggah lampiran Proposal/RAB (PDF/DOCX/JPG/PNG, maks. 5 MB) dan Foto Lokasi opsional.
4. **Dashboard Admin Kelurahan (`/admin`, `/admin/usulan`, `/admin/akun-rt`)**
   - Ringkasan metrik dan **Panel Monitoring Partisipasi RT/RW** (indikator hijau untuk sudah kirim vs abu-abu untuk belum kirim).
   - Manajemen & verifikasi berkas (`DITERIMA`, `PERLU_REVISI`, `MENUNGGU_VERIFIKASI`) + catatan admin, preview/unduh berkas aman melalui `/api/files/[filename]`, serta **Export Laporan CSV & Excel (`.xlsx`)**.
   - Manajemen akun RT/RW & reset password saat terjadi pergantian jabatan Ketua RT/RW.

## Konfigurasi Environment

Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi variabel berikut:

- `DATABASE_URL`: String koneksi PostgreSQL Anda
- `JWT_SECRET`: Secret acak minimal 32 karakter (`openssl rand -base64 32`)
- `UPLOAD_DIR="./storage/uploads"`
- `COOKIE_SECURE="true"` (aktifkan hanya jika diakses melalui HTTPS)

## Menjalankan di Lokal / Server VPS Ubuntu

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma Client
npx prisma generate

# 3. Migrasi / sinkronisasi skema database PostgreSQL
npx prisma migrate dev --name init
# (Atau untuk produksi di VPS: npx prisma migrate deploy / npx prisma db push)

# 4. Seed akun awal (1 Admin, 6 RT/RW, 5 contoh usulan + file PDF dummy)
npx prisma db seed

# 5. Jalankan mode development
npm run dev

# 6. Atau build & jalankan mode produksi (Single-VPS)
npm run build
npm run start
```

## Akun Bawaan Hasil Seeding

- **Admin Kelurahan:** `admin` / `admin123`
- **Pengurus RT/RW:** `RT.01`, `RT.02`, `RT.03`, `RT.04`, `RW.01`, `RW.02` / `rt12345`

> **Catatan Keamanan Produksi:** Segera ganti kata sandi akun `admin` dan akun RT/RW setelah proses deploy ke VPS selesai.
