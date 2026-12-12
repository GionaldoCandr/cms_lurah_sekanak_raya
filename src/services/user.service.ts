import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth";
import type { CreateRtUserInput, UpdateRtUserInput } from "@/lib/validations/user.schema";

export async function authenticateUser(username: string, password: string) {
  const normalized = username.trim().toLowerCase();
  const candidates = await prisma.user.findMany();
  const user = candidates.find((u) => u.username.toLowerCase() === normalized);

  if (!user) {
    return { ok: false as const, reason: "Username atau kata sandi tidak valid." };
  }

  if (!user.isActive) {
    return {
      ok: false as const,
      reason: "Akun wilayah ini sedang dinonaktifkan. Hubungi Admin Kantor Lurah.",
    };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { ok: false as const, reason: "Username atau kata sandi tidak valid." };
  }

  return {
    ok: true as const,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      wilayah: user.wilayah,
      namaKetua: user.namaKetua,
      noHp: user.noHp,
    },
  };
}

export async function listRtAccounts() {
  const users = await prisma.user.findMany({
    where: { role: "RT_RW" },
    orderBy: { username: "asc" },
    select: {
      id: true,
      username: true,
      role: true,
      wilayah: true,
      namaKetua: true,
      noHp: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { proposals: true },
      },
    },
  });

  return users.map((u) => ({
    id: u.id,
    username: u.username,
    role: u.role,
    wilayah: u.wilayah,
    namaKetua: u.namaKetua,
    noHp: u.noHp,
    isActive: u.isActive,
    proposalCount: u._count.proposals,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  }));
}

export async function createRtAccount(input: CreateRtUserInput) {
  const normalizedUsername = input.username.trim().toUpperCase();

  const allUsers = await prisma.user.findMany({
    select: { id: true, username: true },
  });
  const existing = allUsers.find(
    (u) => u.username.toUpperCase() === normalizedUsername
  );

  if (existing) {
    throw new Error(`Username "${normalizedUsername}" sudah terdaftar dalam sistem.`);
  }

  const passwordHash = await hashPassword(input.password);

  return prisma.user.create({
    data: {
      username: normalizedUsername,
      passwordHash,
      role: "RT_RW",
      wilayah: input.wilayah.trim(),
      namaKetua: input.namaKetua.trim(),
      noHp: input.noHp?.trim() || null,
      isActive: true,
    },
    select: {
      id: true,
      username: true,
      role: true,
      wilayah: true,
      namaKetua: true,
      noHp: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function updateRtAccount(id: string, input: UpdateRtUserInput) {
  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true },
  });

  if (!target || target.role !== "RT_RW") {
    throw new Error("Akun RT/RW tidak ditemukan.");
  }

  const data: {
    namaKetua?: string;
    wilayah?: string;
    noHp?: string | null;
    isActive?: boolean;
    passwordHash?: string;
  } = {};

  if (input.namaKetua !== undefined) data.namaKetua = input.namaKetua.trim();
  if (input.wilayah !== undefined) data.wilayah = input.wilayah.trim();
  if (input.noHp !== undefined) data.noHp = input.noHp?.trim() || null;
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.newPassword && input.newPassword.trim().length > 0) {
    data.passwordHash = await hashPassword(input.newPassword.trim());
  }

  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      username: true,
      role: true,
      wilayah: true,
      namaKetua: true,
      noHp: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: { proposals: true },
      },
    },
  });
}

export async function deleteRtAccount(id: string) {
  const target = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      role: true,
      proposals: {
        select: {
          filePath: true,
          fotoPath: true,
          attachments: {
            select: { filePath: true },
          },
        },
      },
    },
  });

  if (!target || target.role !== "RT_RW") {
    throw new Error("Akun RT/RW tidak ditemukan.");
  }

  const storedPaths = new Set<string>();
  for (const prop of target.proposals) {
    if (prop.filePath) storedPaths.add(prop.filePath);
    if (prop.fotoPath) storedPaths.add(prop.fotoPath);
    for (const att of prop.attachments) {
      if (att.filePath) storedPaths.add(att.filePath);
    }
  }

  await prisma.user.delete({ where: { id } });

  return {
    username: target.username,
    storedPaths: Array.from(storedPaths),
  };
}
