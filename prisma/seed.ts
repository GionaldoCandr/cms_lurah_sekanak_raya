import bcrypt from "bcryptjs";
import { AuditAction, PrismaClient, ProposalStatus, Role } from "@prisma/client";
import {
  buildProposalPhotoFolder,
  enrichProposalPhotosMetadata,
  getConfiguredCloudinary,
  isCloudinaryConfigured,
} from "../src/lib/cloudinary";

const prisma = new PrismaClient();

function createValidDummyPng(): Buffer {
  return Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
}

async function uploadSeedPhoto(
  nomorRegister: string,
  judul: string,
  username: string,
  wilayah: string
): Promise<{
  cloudinaryPublicId: string;
  secureUrl: string;
  fileName: string;
  mimeType: string;
  bytes: number;
}> {
  const fileName = `Foto_Lokasi_${username.replace(".", "")}_${nomorRegister.slice(-3)}.png`;

  if (isCloudinaryConfigured()) {
    const { cloudinary: cld } = getConfiguredCloudinary();
    const pngBytes = createValidDummyPng();
    const dataUri = `data:image/png;base64,${pngBytes.toString("base64")}`;
    const { folder, rwSegment, leafSegment } = buildProposalPhotoFolder(
      username,
      wilayah,
      2026
    );
    const slug = judul
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32);
    const publicId = `${leafSegment}_${nomorRegister.toLowerCase()}_${slug}_utama`;

    const uploaded = await cld.uploader.upload(dataUri, {
      folder,
      public_id: publicId,
      overwrite: true,
      resource_type: "image",
      tags: ["musrenbang-2026", rwSegment, leafSegment, nomorRegister, "utama"],
    });

    await enrichProposalPhotosMetadata({
      nomorRegister,
      judul,
      username,
      wilayah,
      photos: [{ cloudinaryPublicId: uploaded.public_id, isPrimary: true }],
    });

    return {
      cloudinaryPublicId: uploaded.public_id,
      secureUrl: uploaded.secure_url,
      fileName,
      mimeType: "image/png",
      bytes: uploaded.bytes,
    };
  }

  return {
    cloudinaryPublicId: `seed/${nomorRegister.toLowerCase()}`,
    secureUrl: "/images/sample-lokasi.svg",
    fileName: `Foto_Lokasi_${username.replace(".", "")}_${nomorRegister.slice(-3)}.svg`,
    mimeType: "image/svg+xml",
    bytes: 1024,
  };
}

async function main() {
  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const rtPasswordHash = await bcrypt.hash("rt12345", 10);

  // 1. Akun Admin Kelurahan
  const adminUser = await prisma.user.upsert({
    where: { usernameNormalized: "admin" },
    update: {
      username: "admin",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      wilayah: "Kantor Kelurahan Sekanak Raya",
      namaKetua: "Bpk. Zawawi, S.IP (Admin Kel. Sekanak Raya)",
      noHp: "081270001001",
      isActive: true,
      tokenVersion: 1,
    },
    create: {
      username: "admin",
      usernameNormalized: "admin",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      wilayah: "Kantor Kelurahan Sekanak Raya",
      namaKetua: "Bpk. Zawawi, S.IP (Admin Kel. Sekanak Raya)",
      noHp: "081270001001",
      isActive: true,
      tokenVersion: 1,
    },
  });

  // 2. 6 Akun RT / RW
  const rtAccountsData = [
    {
      username: "RT.01",
      wilayah: "RT 01 / RW 01 Kel. Sekanak Raya",
      namaKetua: "Bpk. Hendra Wijaya",
      noHp: "081270001011",
    },
    {
      username: "RT.02",
      wilayah: "RT 02 / RW 01 Kel. Sekanak Raya",
      namaKetua: "Bpk. Agus Salim",
      noHp: "081270001012",
    },
    {
      username: "RT.03",
      wilayah: "RT 03 / RW 01 Kel. Sekanak Raya",
      namaKetua: "Ibu Siti Aminah",
      noHp: "081270001013",
    },
    {
      username: "RT.04",
      wilayah: "RT 04 / RW 02 Kel. Sekanak Raya",
      namaKetua: "Bpk. Suryadi",
      noHp: "081270001014",
    },
    {
      username: "RW.01",
      wilayah: "RW 01 Kel. Sekanak Raya",
      namaKetua: "Bpk. H. Darmawan",
      noHp: "081270001021",
    },
    {
      username: "RW.02",
      wilayah: "RW 02 Kel. Sekanak Raya",
      namaKetua: "Bpk. M. Yusuf",
      noHp: "081270001022",
    },
  ];

  const userByUsername: Record<string, { id: string; wilayah: string }> = {};
  for (const acc of rtAccountsData) {
    const normalized = acc.username.toLowerCase();
    const user = await prisma.user.upsert({
      where: { usernameNormalized: normalized },
      update: {
        username: acc.username,
        passwordHash: rtPasswordHash,
        role: Role.RT_RW,
        wilayah: acc.wilayah,
        namaKetua: acc.namaKetua,
        noHp: acc.noHp,
        isActive: true,
        tokenVersion: 1,
      },
      create: {
        username: acc.username,
        usernameNormalized: normalized,
        passwordHash: rtPasswordHash,
        role: Role.RT_RW,
        wilayah: acc.wilayah,
        namaKetua: acc.namaKetua,
        noHp: acc.noHp,
        isActive: true,
        tokenVersion: 1,
      },
    });
    userByUsername[acc.username] = { id: user.id, wilayah: user.wilayah };
  }

  // 3. 5 Data Contoh Usulan Musrenbang (Template Resmi + Foto Lokasi)
  const seedProposals = [
    {
      nomorRegister: "REG-2026-001",
      username: "RT.01",
      judul: "Semenisasi & Perbaikan Pelantar Jalan Gang Melati",
      kategori: "Infrastruktur Jalan & Jembatan",
      alamatLokasi: "Gg. Melati RT 01 / RW 01 Kel. Sekanak Raya",
      volumeSatuan: "140 Meter",
      dimensi: "Panjang 140m x Lebar 2.5m",
      deskripsi:
        "Kondisi pelantar semen berlubang dan tergenang air pasang saat hujan, merupakan akses utama 65 KK menuju dermaga Sekanak Raya.",
      status: ProposalStatus.DITERIMA,
      catatanAdmin:
        "Data lokasi, volume, dan foto jelas. Disetujui masuk daftar prioritas Musrenbang Kelurahan Sekanak Raya 2026.",
    },
    {
      nomorRegister: "REG-2026-002",
      username: "RT.02",
      judul: "Normalisasi & Pembuatan Tutup Beton Saluran Drainase",
      kategori: "Drainase & Sanitasi",
      alamatLokasi: "Jl. Hang Tuah Lorong Kenanga RT 02 / RW 01",
      volumeSatuan: "95 Meter",
      dimensi: "Panjang 95m x Lebar 0.8m x Dalam 0.7m",
      deskripsi:
        "Saluran parit sering tersumbat sedimen sehingga air meluap ke pekarangan rumah warga saat curah hujan tinggi.",
      status: ProposalStatus.DITERIMA,
      catatanAdmin:
        "Diverifikasi oleh pihak Kelurahan. Layak diteruskan ke forum Musrenbang Kecamatan Belakang Padang.",
    },
    {
      nomorRegister: "REG-2026-003",
      username: "RW.01",
      judul: "Pengadaan Lampu Penerangan Jalan Umum (PJU) Tenaga Surya",
      kategori: "Penerangan Jalan Umum",
      alamatLokasi: "Jalur Penghubung Pesisir RW 01 Kel. Sekanak Raya",
      volumeSatuan: "8 Titik",
      dimensi: "8 Tiang PJU Tinggi 7m (Solar Cell)",
      deskripsi:
        "Meningkatkan keamanan dan kenyamanan aktivitas warga serta nelayan pada malam hari di jalur penghubung antar RT.",
      status: ProposalStatus.MENUNGGU_VERIFIKASI,
      catatanAdmin: null,
    },
    {
      nomorRegister: "REG-2026-004",
      username: "RT.01",
      judul: "Rehabilitasi Atap & Sarana Posyandu Melati Kepulauan",
      kategori: "Fasilitas Sosial & Umum",
      alamatLokasi: "Gedung Posyandu Melati RT 01 / RW 01",
      volumeSatuan: "1 Unit",
      dimensi: "Luas Bangunan 6m x 8m",
      deskripsi:
        "Atap seng mengalami kebocoran saat hujan sehingga mengganggu kegiatan pemeriksaan rutin balita, ibu hamil, dan lansia.",
      status: ProposalStatus.MENUNGGU_VERIFIKASI,
      catatanAdmin: null,
    },
    {
      nomorRegister: "REG-2026-005",
      username: "RT.04",
      judul: "Pengadaan Sarana Pengolahan Hasil Laut & Gerobak UMKM Pesisir",
      kategori: "Pemberdayaan Ekonomi/UMKM",
      alamatLokasi: "Sentra Nelayan RT 04 / RW 02 Kel. Sekanak Raya",
      volumeSatuan: "10 Paket",
      dimensi: "10 Gerobak & Peralatan Pengolahan Standar",
      deskripsi:
        "Mendukung kelompok ibu-ibu nelayan dan pelaku usaha mikro pengolah ikan salai agar memiliki peralatan higienis dan kemasan layak jual.",
      status: ProposalStatus.PERLU_REVISI,
      catatanAdmin:
        "Mohon unggah ulang foto lokasi sentra nelayan yang lebih terang serta jelaskan nama kelompok penerima manfaat di deskripsi.",
    },
  ];

  for (const item of seedProposals) {
    const owner = userByUsername[item.username];
    if (!owner) continue;

    const photo = await uploadSeedPhoto(
      item.nomorRegister,
      item.judul,
      item.username,
      owner.wilayah
    );

    const savedProposal = await prisma.proposal.upsert({
      where: { nomorRegister: item.nomorRegister },
      update: {
        judul: item.judul,
        kategori: item.kategori,
        alamatLokasi: item.alamatLokasi,
        volumeSatuan: item.volumeSatuan,
        dimensi: item.dimensi,
        deskripsi: item.deskripsi,
        status: item.status,
        catatanAdmin: item.catatanAdmin,
        verifiedAt: item.status !== ProposalStatus.MENUNGGU_VERIFIKASI ? new Date() : null,
        verifiedById:
          item.status !== ProposalStatus.MENUNGGU_VERIFIKASI ? adminUser.id : null,
        userId: owner.id,
      },
      create: {
        nomorRegister: item.nomorRegister,
        judul: item.judul,
        kategori: item.kategori,
        alamatLokasi: item.alamatLokasi,
        volumeSatuan: item.volumeSatuan,
        dimensi: item.dimensi,
        deskripsi: item.deskripsi,
        status: item.status,
        catatanAdmin: item.catatanAdmin,
        verifiedAt: item.status !== ProposalStatus.MENUNGGU_VERIFIKASI ? new Date() : null,
        verifiedById:
          item.status !== ProposalStatus.MENUNGGU_VERIFIKASI ? adminUser.id : null,
        userId: owner.id,
      },
    });

    await prisma.proposalPhoto.deleteMany({
      where: { proposalId: savedProposal.id },
    });
    await prisma.proposalPhoto.create({
      data: {
        proposalId: savedProposal.id,
        cloudinaryPublicId: photo.cloudinaryPublicId,
        secureUrl: photo.secureUrl,
        fileName: photo.fileName,
        mimeType: photo.mimeType,
        bytes: photo.bytes,
        isPrimary: true,
      },
    });
  }

  const existingLogs = await prisma.auditLog.count();
  if (existingLogs === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: adminUser.id,
        actorName: adminUser.username,
        actorRole: adminUser.role,
        action: AuditAction.USER_CREATED,
        entityType: "User",
        summary: "Inisialisasi data awal (seeding) 1 akun Admin dan 6 akun wilayah RT/RW.",
      },
    });
  }

  console.log("Seeding selesai: 1 Admin, 6 akun RT/RW, dan 5 proposal Musrenbang.");
}

main()
  .catch((err) => {
    console.error("Error seeding database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
