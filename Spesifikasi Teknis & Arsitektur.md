# Spesifikasi Teknis & Arsitektur: Portal Kelurahan & Sistem E-Musrenbang

## 1. Deskripsi Permasalahan (Problem Statement)

- **Kondisi Saat Ini (As-Is):** Proses pengajuan usulan Musyawarah Perencanaan Pembangunan (Musrenbang) dari tingkat RT/RW ke Kantor Kelurahan masih dilakukan secara konvensional (tatap muka langsung dan penyerahan berkas fisik/manual). Hal ini memakan waktu, menyulitkan pelacakan status berkas, dan menyulitkan pihak kelurahan dalam merekapitulasi RT/RW mana saja yang sudah atau belum mengumpulkan usulan.
- **Tujuan Sistem (To-Be):** Membangun platform berbasis web yang menggabungkan **Profil Publik Kelurahan (Company Profile)** dengan **Sistem Pengajuan & Register Berkas Musrenbang Online** berbasis peran (_Role-Based Access Control_). Sistem ini memfasilitasi pengiriman dokumen digital (termasuk format `TAMPLATE USULAN.xlsx` dan foto dokumentasi lapangan) dari pengurus RT/RW langsung ke dashboard Lurah/Staf Kelurahan tanpa perlu tatap muka, sekaligus menjadi proyek demonstrasi ujian akhir diklat pimpinan.
- **Batasan Akses & Sensitivitas Data:**
  - Masyarakat umum (_warga_) hanya memiliki akses baca (_read-only_) pada halaman informasi publik.
  - Input data dan unggah dokumen hanya dilakukan oleh akun terverifikasi milik pengurus RT/RW (`RT.01`, `RW.01`, dst.).
  - Meskipun tidak mengumpulkan data kependudukan sensitif secara massal, sistem tetap menyimpan data alamat lokasi usulan, dokumentasi foto lapangan, dan dokumen perencanaan resmi instansi kelurahan sehingga wajib menggunakan infrastruktur server terisolasi (bukan layanan gratisan publik) dan tata kelola akses yang terkendali.

---

## 2. Daftar Kebutuhan Sistem (Requirements)

### A. Kebutuhan Fungsional (Functional Requirements)

#### 1. Modul Publik (Akses Tanpa Login — Warga & Umum)

- **Beranda (Landing Page):** Informasi ringkas kelurahan, sambutan Lurah, statistik ringkas usulan masuk (tanpa mengekspos detail berkas internal), dan alur pengajuan Musrenbang.
- **Profil Kelurahan:** Halaman informasi Visi & Misi serta bagan Struktur Organisasi Kantor Kelurahan.
- **Portal Autentikasi:** Halaman login terpusat untuk akun internal (`Admin Kelurahan` dan `User RT/RW`).

#### 2. Modul Pengusul — Role RT/RW (Authenticated)

- **Autentikasi Berbasis Wilayah:** Login menggunakan _username_ standar wilayah (contoh: `RT.01`, `RT.02`, `RW.01`) dan _password_ yang didistribusikan oleh Admin Kelurahan (tanpa fitur registrasi mandiri oleh publik).
- **Formulir Pengajuan & Unggah Berkas:**
  - Input metadata usulan: Judul Kegiatan, Kategori Pembangunan, Lokasi Spesifik (Jalan/Gang/RT/RW), Estimasi Anggaran, dan Deskripsi Singkat.verifikasi melibatkan Kasi
  - Unggah dokumen lampiran: Mendukung file spreadsheet (`TAMPLATE USULAN.xlsx` / `.xls`), dokumen proposal (`.pdf` / `.docx`), dan foto dokumentasi kondisi lapangan (`.jpg` / `.png`).
  - Penerbitan otomatis **Nomor Register** (contoh: `REG-2026-001`) setelah berkas berhasil terkirim.
- **Monitoring Riwayat Usulan:** Melihat daftar berkas yang pernah dikirim oleh RT/RW terkait beserta status verifikasinya (`Menunggu Verifikasi`, `Diterima / Ter-register`, atau `Perlu Revisi`) dan catatan dari pihak kelurahan.

#### 3. Modul Administrator — Role Lurah & Staf Operator (Authenticated)

- **Dashboard Monitoring Partisipasi RT/RW:** Menampilkan ringkasan total berkas masuk serta matriks status partisipasi untuk memantau secara langsung RT/RW mana yang **sudah mengirim** dan **belum mengirim** berkas.
- **Manajemen & Verifikasi Berkas:**
  - Melihat detail usulan, mengunduh file `TAMPLATE USULAN.xlsx` dan foto dokumentasi yang diunggah RT/RW.
  - Memvalidasi usulan, mengubah status berkas, dan menambahkan catatan revisi.
  - Fitur **Export Rekapitulasi** seluruh usulan ke format `.xlsx` / `.csv` untuk kebutuhan rapat Musrenbang dan bahan presentasi diklat.
- **Manajemen Akun & Rotasi Jabatan RT/RW:** Admin dapat menambahkan akun wilayah baru, memperbarui nama ketua RT/RW aktif, serta melakukan **Reset Password** sewaktu-waktu apabila terjadi pergantian jabatan pengurus RT/RW.

### B. Kebutuhan Non-Fungsional & Keamanan (Non-Functional & Security)

- **Isolasi Infrastruktur (Dedicated Environment):** Sistem dan database di-hosting pada 1 unit VPS privat khusus (bukan _free-tier_ publik pihak ketiga) agar kepemilikan data dan akses server dapat diserahterimakan sepenuhnya kepada pihak kelurahan/klien.
- **Keamanan Akses & Penyimpanan File:**
  - Seluruh komunikasi wajib menggunakan enkripsi HTTPS (SSL/TLS).
  - Password disimpan menggunakan _hashing_ satu arah (`bcrypt`).
  - File unggahan (`TAMPLATE USULAN.xlsx`, PDF, Foto) disimpan di direktori privat di luar folder publik web (`./storage/uploads/`) dan hanya dapat diakses melalui _endpoint_ terautentikasi sesuai hak akses pemilik berkas atau Admin.
  - Validasi ketat tipe file (_MIME type_) dan batas ukuran maksimal (maks. 5–10 MB per unggahan) untuk mencegah eksploitasi unggahan berbahaya.
- **Audit Log Sederhana:** Mencatat waktu pembuatan, waktu pembaruan status verifikasi, dan riwayat perubahan akun RT/RW.

---

## 3. Rekomendasi Tech Stack

| Layer                      | Teknologi                                                          | Alasan Pemilihan & Pertimbangan Keamanan                                                                                                                      |
| :------------------------- | :----------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Frontend & Backend**     | **Next.js (App Router) + TypeScript**                              | Arsitektur full-stack modular dalam satu codebase; memisahkan halaman publik (SSR/SSG cepat) dengan rute terproteksi (`/portal` dan `/admin`).                |
| **Styling & UI**           | **Tailwind CSS + Lucide Icons**                                    | Mempercepat pembangunan antarmuka responsif dan bersih sesuai prototipe desain tanpa beban library berat.                                                     |
| **Validasi Data**          | **Zod**                                                            | Memastikan seluruh input form dan parameter API tervalidasi ketat di sisi klien maupun server.                                                                |
| **Autentikasi**            | **Custom JWT (`jose`) + HTTP-Only Cookie + `bcryptjs`**            | Mendukung login berbasis `username` wilayah (`RT.01`) tanpa ketergantungan email atau layanan autentikasi pihak ketiga eksternal.                             |
| **Database & ORM**         | **PostgreSQL + Prisma ORM**                                        | Relasi data terstruktur antara tabel `User`, `Proposal`, dan `AuditLog` dengan perlindungan bawaan terhadap _SQL Injection_.                                  |
| **File Storage**           | **Local Encrypted/Private Disk Storage (VPS)**                     | File `.xlsx`, `.pdf`, dan foto disimpan langsung di disk VPS privat klien; menghindari kebocoran data ke layanan storage gratisan pihak ketiga.               |
| **Infrastruktur & Deploy** | **1x VPS Ubuntu (1–2 vCPU, 2 GB RAM) + Nginx + PM2 + Certbot SSL** | Isolasi penuh dalam satu server dedicated yang biayanya terukur, mudah diserahterimakan akses root/akunnya ke klien, dan bebas risiko limitasi akun gratisan. |

---

## 4. Poin Konfirmasi Kontrak untuk Meeting Besok Siang

Agar tim developer terlindungi secara hukum dan teknis terkait kekhawatiran pengelolaan data instansi, pastikan 4 poin berikut disepakati tertulis/lisan saat meeting siang besok:

1. **Status Penggunaan Sistem (Simulasi Diklat vs Operasional Resmi):**
   - Konfirmasi apakah domain dan server ini digunakan khusus untuk **simulasi presentasi ujian diklat Pak Zawawi**, atau akan langsung dipakai sebagai sistem operasional resmi kantor kelurahan setelah ujian selesai.
2. **Kepemilikan Akun Infrastruktur (Server & Domain):**
   - Akun VPS dan Domain didaftarkan atas nama/email perwakilan kelurahan (atau diserahterimakan kredensial penuhnya setelah pelunasan) sehingga pihak kelurahan memegang kendali penuh sebagai _Data Controller_ (Pengendali Data) sesuai prinsip UU PDP.
3. **Batas Tanggung Jawab Data & Konten:**
   - Pihak developer bertanggung jawab atas keamanan teknis aplikasi dan konfigurasi awal server, sementara kerahasiaan distribusi akun (`RT.01`, `RW.01`) serta validitas dokumen yang diunggah menjadi tanggung jawab Admin Kelurahan.
4. **Kunci Scope & Jadwal Revisi:**
   - Menyepakati format final kolom `TAMPLATE USULAN.xlsx` dan struktur organisasi kelurahan saat meeting agar tidak ada perubahan struktur database di tengah pengerjaan yang mepet.
