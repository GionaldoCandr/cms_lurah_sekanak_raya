import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash("admin123", 10);

  // Akun Admin Kelurahan (Akun RT/RW dibuat langsung oleh Admin melalui /admin/akun-rt)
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

  // Hapus akun dummy RT/RW bawaan jika masih ada agar Admin dapat membuat akun resmi sendiri
  await prisma.user.deleteMany({
    where: {
      role: Role.RT_RW,
      username: {
        in: ["RT.01", "RT.02", "RT.03", "RT.04", "RW.01", "RW.02"],
      },
    },
  });

  console.log("Seeding selesai: akun Admin aktif; akun RT/RW dikelola langsung oleh Admin.");
}

main()
  .catch((err) => {
    console.error("Error seeding database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
