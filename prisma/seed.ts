import fs from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { put } from "@vercel/blob";
import { AttachmentKind, PrismaClient, ProposalStatus, Role } from "@prisma/client";

const prisma = new PrismaClient();

function createValidDummyPdf(title: string, nomorRegister: string, wilayah: string): Buffer {
  const safeText = (str: string) => str.replace(/[()\\]/g, "");
  const streamContent = [
    "BT",
    "/F1 14 Tf",
    "50 760 Td",
    "(PEMERINTAH KOTA BATAM - KELURAHAN SEKANAK RAYA) Tj",
    "0 -24 Td",
    "/F1 11 Tf",
    `(DOKUMEN USULAN E-MUSRENBANG : ${safeText(nomorRegister)}) Tj`,
    "0 -20 Td",
    `(WILAYAH PENGUSUL : ${safeText(wilayah)}) Tj`,
    "0 -20 Td",
    `(JUDUL : ${safeText(title)}) Tj`,
    "0 -28 Td",
    "(Dokumen lampiran contoh siap unduh untuk demo sistem E-Musrenbang.) Tj",
    "ET",
  ].join("\n");

  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n"
  );
  objects.push(
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, "utf8")} >>\nstream\n${streamContent}\nendstream\nendobj\n`
  );
  objects.push(
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefPos = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}

function createValidDummyPng(): Buffer {
  // Valid 1x1 PNG image bytes for seeded documentation preview/download
  return Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
}

async function main() {
  const uploadDir = path.resolve(
    process.cwd(),
    process.env.UPLOAD_DIR || "./storage/uploads"
  );
  await fs.mkdir(uploadDir, { recursive: true });

  const adminPasswordHash = await bcrypt.hash("admin123", 10);
  const rtPasswordHash = await bcrypt.hash("rt12345", 10);

  // 1. Akun Admin Kelurahan
  await prisma.user.upsert({
    where: { username: "admin" },
    update: {
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      wilayah: "Kantor Kelurahan Sekanak Raya",
      namaKetua: "Bpk. Zawawi, S.IP (Admin Kel. Sekanak Raya)",
      noHp: "081270001001",
      isActive: true,
    },
    create: {
      username: "admin",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      wilayah: "Kantor Kelurahan Sekanak Raya",
      namaKetua: "Bpk. Zawawi, S.IP (Admin Kel. Sekanak Raya)",
      noHp: "081270001001",
      isActive: true,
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
    const user = await prisma.user.upsert({
      where: { username: acc.username },
      update: {
        passwordHash: rtPasswordHash,
        role: Role.RT_RW,
        wilayah: acc.wilayah,
        namaKetua: acc.namaKetua,
        noHp: acc.noHp,
        isActive: true,
      },
      create: {
        username: acc.username,
        passwordHash: rtPasswordHash,
        role: Role.RT_RW,
        wilayah: acc.wilayah,
        namaKetua: acc.namaKetua,
        noHp: acc.noHp,
        isActive: true,
      },
    });
    userByUsername[acc.username] = { id: user.id, wilayah: user.wilayah };
  }

  // 3. 5 Data Contoh Proposal Musrenbang + File PDF Dummy di ./storage/uploads/
  const seedProposals = [
    {
      nomorRegister: "REG-2026-001",
      username: "RT.01",
      judul: "Semenisasi & Perbaikan Pelantar Jalan Gang Melati",
      kategori: "Infrastruktur Jalan & Jembatan",
      lokasi: "Gg. Melati RT 01 / RW 01 (Panjang 140m x Lebar 2.5m)",
      estimasiAnggaran: 48000000,
      deskripsi:
        "Kondisi pelantar semen berlubang dan tergenang air pasang saat hujan, merupakan akses utama 65 KK menuju dermaga Sekanak Raya.",
      fileName: "Proposal_RAB_Semenisasi_RT01.pdf",
      filePath: "seed_proposal_reg_2026_001.pdf",
      status: ProposalStatus.DITERIMA,
      catatanAdmin:
        "Berkas proposal dan RAB lengkap. Disetujui masuk daftar prioritas Musrenbang Kelurahan Sekanak Raya 2026.",
    },
    {
      nomorRegister: "REG-2026-002",
      username: "RT.02",
      judul: "Normalisasi & Pembuatan Tutup Beton Saluran Drainase",
      kategori: "Drainase & Sanitasi",
      lokasi: "Jl. Hang Tuah Lorong Kenanga RT 02 (Panjang 95m x Lebar 0.8m)",
      estimasiAnggaran: 35000000,
      deskripsi:
        "Saluran parit sering tersumbat sedimen sehingga air meluap ke pekarangan rumah warga saat curah hujan tinggi.",
      fileName: "Usulan_Drainase_RT02_2026.pdf",
      filePath: "seed_proposal_reg_2026_002.pdf",
      status: ProposalStatus.DITERIMA,
      catatanAdmin:
        "Diverifikasi oleh Seksi PPKM & LPM. Layak diteruskan ke forum Musrenbang Kecamatan Belakang Padang.",
    },
    {
      nomorRegister: "REG-2026-003",
      username: "RW.01",
      judul: "Pengadaan 8 Titik Lampu Penerangan Jalan Umum (PJU) Tenaga Surya",
      kategori: "Penerangan Jalan Umum",
      lokasi: "Jalur Penghubung Pesisir RW 01 (8 Titik Tiang PJU Solar Cell)",
      estimasiAnggaran: 60000000,
      deskripsi:
        "Meningkatkan keamanan dan kenyamanan aktivitas warga serta nelayan pada malam hari di jalur penghubung antar RT.",
      fileName: "Proposal_PJU_SolarCell_RW01.pdf",
      filePath: "seed_proposal_reg_2026_003.pdf",
      status: ProposalStatus.MENUNGGU_VERIFIKASI,
      catatanAdmin: null,
    },
    {
      nomorRegister: "REG-2026-004",
      username: "RT.01",
      judul: "Rehabilitasi Atap & Sarana Posyandu Melati Kepulauan",
      kategori: "Fasilitas Sosial & Umum",
      lokasi: "Gedung Posyandu Melati RT 01 / RW 01 (1 Unit 6m x 8m)",
      estimasiAnggaran: 42000000,
      deskripsi:
        "Atap seng mengalami kebocoran saat hujan sehingga mengganggu kegiatan pemeriksaan rutin balita, ibu hamil, dan lansia.",
      fileName: "RAB_Rehab_Posyandu_RT01.pdf",
      filePath: "seed_proposal_reg_2026_004.pdf",
      status: ProposalStatus.MENUNGGU_VERIFIKASI,
      catatanAdmin: null,
    },
    {
      nomorRegister: "REG-2026-005",
      username: "RT.04",
      judul: "Pengadaan Sarana Pengolahan Hasil Laut & Gerobak UMKM Pesisir",
      kategori: "Pemberdayaan Ekonomi/UMKM",
      lokasi: "Sentra Nelayan RT 04 / RW 02 (10 Paket Peralatan UMKM)",
      estimasiAnggaran: 55000000,
      deskripsi:
        "Mendukung kelompok ibu-ibu nelayan dan pelaku usaha mikro pengolah ikan salai agar memiliki peralatan higienis dan kemasan layak jual.",
      fileName: "Proposal_UMKM_Nelayan_RT04.pdf",
      filePath: "seed_proposal_reg_2026_005.pdf",
      status: ProposalStatus.PERLU_REVISI,
      catatanAdmin:
        "Mohon melampirkan daftar nama 10 anggota kelompok UMKM penerima manfaat serta rincian harga satuan peralatan pada RAB.",
    },
  ];

  for (const item of seedProposals) {
    const owner = userByUsername[item.username];
    if (!owner) continue;

    const pdfBytes = createValidDummyPdf(
      item.judul,
      item.nomorRegister,
      owner.wilayah
    );

    const fotoName = `Foto_Lokasi_${item.username.replace(".", "")}_${item.nomorRegister.slice(-3)}.png`;
    const fotoLocalName = `seed_foto_${item.nomorRegister.toLowerCase().replace(/-/g, "_")}.png`;
    const pngBytes = createValidDummyPng();

    let storedFilePath = item.filePath;
    let storedFotoPath = fotoLocalName;

    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const uploadedPdf = await put(`musrenbang/${item.filePath}`, pdfBytes, {
        access: "public",
        contentType: "application/pdf",
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      const uploadedPng = await put(`musrenbang/${fotoLocalName}`, pngBytes, {
        access: "public",
        contentType: "image/png",
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      storedFilePath = uploadedPdf.url;
      storedFotoPath = uploadedPng.url;
    } else {
      await fs.writeFile(path.join(uploadDir, item.filePath), pdfBytes);
      await fs.writeFile(path.join(uploadDir, fotoLocalName), pngBytes);
    }

    const savedProposal = await prisma.proposal.upsert({
      where: { nomorRegister: item.nomorRegister },
      update: {
        judul: item.judul,
        kategori: item.kategori,
        lokasi: item.lokasi,
        estimasiAnggaran: item.estimasiAnggaran,
        deskripsi: item.deskripsi,
        fileName: item.fileName,
        filePath: storedFilePath,
        fileMimeType: "application/pdf",
        fotoName,
        fotoPath: storedFotoPath,
        fotoMimeType: "image/png",
        status: item.status,
        catatanAdmin: item.catatanAdmin,
        userId: owner.id,
      },
      create: {
        nomorRegister: item.nomorRegister,
        judul: item.judul,
        kategori: item.kategori,
        lokasi: item.lokasi,
        estimasiAnggaran: item.estimasiAnggaran,
        deskripsi: item.deskripsi,
        fileName: item.fileName,
        filePath: storedFilePath,
        fileMimeType: "application/pdf",
        fotoName,
        fotoPath: storedFotoPath,
        fotoMimeType: "image/png",
        status: item.status,
        catatanAdmin: item.catatanAdmin,
        userId: owner.id,
      },
    });

    await prisma.proposalAttachment.deleteMany({
      where: { proposalId: savedProposal.id },
    });
    await prisma.proposalAttachment.createMany({
      data: [
        {
          proposalId: savedProposal.id,
          kind: AttachmentKind.PROPOSAL,
          fileName: item.fileName,
          filePath: storedFilePath,
          fileMimeType: "application/pdf",
          fileSize: pdfBytes.length,
        },
        {
          proposalId: savedProposal.id,
          kind: AttachmentKind.FOTO,
          fileName: fotoName,
          filePath: storedFotoPath,
          fileMimeType: "image/png",
          fileSize: pngBytes.length,
        },
      ],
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
