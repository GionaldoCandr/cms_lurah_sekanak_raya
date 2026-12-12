export const PROPOSAL_CATEGORIES = [
  "Infrastruktur Jalan & Jembatan",
  "Drainase & Sanitasi",
  "Penerangan Jalan Umum",
  "Fasilitas Sosial & Umum",
  "Pemberdayaan Ekonomi/UMKM",
] as const;

export type ProposalCategory = (typeof PROPOSAL_CATEGORIES)[number];

export type ProposalStatusType = "MENUNGGU_VERIFIKASI" | "DITERIMA" | "PERLU_REVISI";

export const PROPOSAL_STATUS_META: Record<
  ProposalStatusType,
  { label: string; shortLabel: string; description: string }
> = {
  MENUNGGU_VERIFIKASI: {
    label: "Menunggu Verifikasi",
    shortLabel: "Menunggu",
    description: "Berkas telah masuk dan menunggu pemeriksaan pihak kelurahan.",
  },
  DITERIMA: {
    label: "Diterima / Teregister",
    shortLabel: "Diterima",
    description: "Berkas diverifikasi lengkap dan siap dibahas di forum Musrenbang.",
  },
  PERLU_REVISI: {
    label: "Perlu Revisi",
    shortLabel: "Perlu Revisi",
    description: "Berkas memerlukan perbaikan data atau lampiran sesuai catatan kelurahan.",
  },
};

export const KELURAHAN_PROFILE = {
  namaInstansi: "Kelurahan Sekanak Raya",
  kecamatan: "Kecamatan Belakang Padang",
  kota: "Kota Batam",
  provinsi: "Provinsi Kepulauan Riau",
  alamat: "Jl. Hang Tuah Kel. Sekanak Raya, Kec. Belakang Padang, Kota Batam",
  email: "kel.sekanakraya@batam.go.id",
  telepon: "(0778) 312-xxx",
  luasDaratan: "± 5,02 km² (Wilayah Kerja Kepulauan ± 92 km²)",
  jumlahPenduduk: "6.378 Jiwa (Data Disdukcapil 2025)",
  jumlahRwRt: "6 RW & 20 RT",
  camat: "Bpk. Abd Hanafi, SE",
  lurah: {
    nama: "Muhammad Rohman, S.Pd.I",
    nip: "NIP. 19750724 201001 1 009",
    jabatan: "Lurah Sekanak Raya",
  },
  sekretaris: {
    nama: "Rosfadilah, SE",
    nip: "NIP. 19770314 200801 2 016",
    jabatan: "Sekretaris Kelurahan",
  },
  kasi: [
    {
      seksi: "Seksi Pemerintahan & Pelayanan Umum",
      nama: "Supriati, SE",
      nip: "NIP. 19690729 198903 2 005",
      badgeClass: "bg-blue-100 text-blue-800",
      cardClass: "bg-slate-50 border-slate-200",
      staf: ["Sari Anggriani", "Rodiyal Safitra"],
    },
    {
      seksi: "Seksi Pembangunan, Pemberdayaan & Kesra (E-Musrenbang)",
      nama: "Zawawi, S.IP",
      nip: "NIP. 19760417 200212 1 008",
      badgeClass: "bg-emerald-100 text-emerald-800",
      cardClass: "bg-emerald-50/70 border-2 border-emerald-500/40",
      staf: ["Abelfin A (NIP. 19780806 200901 1 010)", "Raminayani (NIP. 19810527 200901 2 005)"],
    },
    {
      seksi: "Seksi Keamanan & Ketertiban Umum (Trantib)",
      nama: "Azman, SST",
      nip: "NIP. 19690814 198903 1 006",
      badgeClass: "bg-amber-100 text-amber-800",
      cardClass: "bg-slate-50 border-slate-200",
      staf: ["Hamir"],
    },
  ],
  batasWilayah: [
    { arah: "Sebelah Utara", wilayah: "Kelurahan Tanjung Sari, Kecamatan Belakang Padang" },
    { arah: "Sebelah Selatan", wilayah: "Kelurahan Kasu, Kecamatan Belakang Padang" },
    { arah: "Sebelah Barat", wilayah: "Kelurahan Pemping, Kecamatan Belakang Padang" },
    { arah: "Sebelah Timur", wilayah: "Kelurahan Tanjung Riau, Kecamatan Sekupang" },
  ],
};
