import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminUsername = (process.env.ADMIN_SEED_USERNAME || "AdminLurahSekanak").trim();
  const adminUsernameNormalized = adminUsername.toLowerCase();
  const seedPassword = process.env.ADMIN_SEED_PASSWORD?.trim();

  const existingAdmin = await prisma.user.findFirst({
    where: { role: Role.ADMIN },
    select: { id: true, username: true },
  });

  if (!existingAdmin && !seedPassword) {
    throw new Error(
      "ADMIN_SEED_PASSWORD wajib diisi di environment saat membuat akun Admin pertama kali."
    );
  }

  const passwordHash = seedPassword ? await bcrypt.hash(seedPassword, 10) : undefined;

  if (existingAdmin) {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: {
        username: adminUsername,
        usernameNormalized: adminUsernameNormalized,
        ...(passwordHash ? { passwordHash, tokenVersion: { increment: 1 } } : {}),
        wilayah: "Kantor Kelurahan Sekanak Raya",
        namaKetua: "Bpk. Zawawi, S.IP (Admin Kel. Sekanak Raya)",
        noHp: "081270001001",
        isActive: true,
      },
    });
    console.log(
      `Seeding selesai: akun Admin "${adminUsername}" diperbarui${
        passwordHash ? " (dengan kata sandi baru)" : " (kata sandi dipertahankan)"
      }.`
    );
    return;
  }

  await prisma.user.create({
    data: {
      username: adminUsername,
      usernameNormalized: adminUsernameNormalized,
      passwordHash: passwordHash!,
      role: Role.ADMIN,
      wilayah: "Kantor Kelurahan Sekanak Raya",
      namaKetua: "Bpk. Zawawi, S.IP (Admin Kel. Sekanak Raya)",
      noHp: "081270001001",
      isActive: true,
      tokenVersion: 1,
    },
  });

  console.log(
    `Seeding selesai: 1 akun Admin ("${adminUsername}") siap digunakan. Akun RT/RW dibuat dari dashboard Admin.`
  );
}

main()
  .catch((err) => {
    console.error("Error seeding database:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
