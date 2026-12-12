import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { deleteCloudinaryImage } from "@/lib/cloudinary";
import type { CreateRtUserInput, UpdateRtUserInput } from "@/lib/validations/user.schema";
import { writeAuditLog } from "./audit.service";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;

export interface ActorContext {
  userId: string;
  username: string;
  role: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function authenticateUser(
  username: string,
  password: string,
  clientInfo?: { ipAddress?: string; userAgent?: string }
) {
  const normalized = username.trim().toLowerCase();
  const windowStart = new Date(Date.now() - LOGIN_WINDOW_MS);

  const recentFailures = await prisma.auditLog.count({
    where: {
      action: "LOGIN_FAILED",
      createdAt: { gte: windowStart },
      OR: [
        { actorName: normalized },
        ...(clientInfo?.ipAddress && clientInfo.ipAddress !== "unknown"
          ? [{ ipAddress: clientInfo.ipAddress }]
          : []),
      ],
    },
  });

  if (recentFailures >= MAX_FAILED_LOGIN_ATTEMPTS) {
    return {
      ok: false as const,
      rateLimited: true as const,
      reason:
        "Terlalu banyak percobaan login gagal. Demi keamanan, silakan tunggu 15 menit sebelum mencoba lagi.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { usernameNormalized: normalized },
    select: {
      id: true,
      username: true,
      passwordHash: true,
      role: true,
      wilayah: true,
      namaKetua: true,
      noHp: true,
      isActive: true,
      tokenVersion: true,
    },
  });

  if (!user) {
    await writeAuditLog({
      actorName: normalized,
      actorRole: "ANONYMOUS",
      action: "LOGIN_FAILED",
      entityType: "Auth",
      summary: `Percobaan login gagal untuk username "${normalized}" (akun tidak ditemukan).`,
      ipAddress: clientInfo?.ipAddress,
      userAgent: clientInfo?.userAgent,
    });
    return { ok: false as const, reason: "Username atau kata sandi tidak valid." };
  }

  if (!user.isActive) {
    await writeAuditLog({
      actorId: user.id,
      actorName: user.username,
      actorRole: user.role,
      action: "LOGIN_FAILED",
      entityType: "Auth",
      entityId: user.id,
      summary: `Login ditolak karena akun wilayah ${user.username} sedang dinonaktifkan.`,
      ipAddress: clientInfo?.ipAddress,
      userAgent: clientInfo?.userAgent,
    });
    return {
      ok: false as const,
      reason: "Akun wilayah ini sedang dinonaktifkan. Hubungi Admin Kantor Lurah.",
    };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    await writeAuditLog({
      actorId: user.id,
      actorName: user.username,
      actorRole: user.role,
      action: "LOGIN_FAILED",
      entityType: "Auth",
      entityId: user.id,
      summary: `Login gagal untuk akun ${user.username} (kata sandi salah).`,
      ipAddress: clientInfo?.ipAddress,
      userAgent: clientInfo?.userAgent,
    });
    return { ok: false as const, reason: "Username atau kata sandi tidak valid." };
  }

  await writeAuditLog({
    actorId: user.id,
    actorName: user.username,
    actorRole: user.role,
    action: "LOGIN_SUCCESS",
    entityType: "Auth",
    entityId: user.id,
    summary: `Pengguna ${user.username} (${user.role}) berhasil login.`,
    ipAddress: clientInfo?.ipAddress,
    userAgent: clientInfo?.userAgent,
  });

  return {
    ok: true as const,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      wilayah: user.wilayah,
      namaKetua: user.namaKetua,
      noHp: user.noHp,
      tokenVersion: user.tokenVersion,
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

export async function createRtAccount(input: CreateRtUserInput, actor?: ActorContext) {
  const displayUsername = input.username.trim().toUpperCase();
  const normalizedUsername = displayUsername.toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { usernameNormalized: normalizedUsername },
    select: { id: true },
  });

  if (existing) {
    throw new Error(`Username "${displayUsername}" sudah terdaftar dalam sistem.`);
  }

  const passwordHash = await hashPassword(input.password);

  return prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        username: displayUsername,
        usernameNormalized: normalizedUsername,
        passwordHash,
        role: "RT_RW",
        wilayah: input.wilayah.trim(),
        namaKetua: input.namaKetua.trim(),
        noHp: input.noHp?.trim() || null,
        isActive: true,
        tokenVersion: 1,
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

    if (actor) {
      await writeAuditLog(
        {
          actorId: actor.userId,
          actorName: actor.username,
          actorRole: actor.role,
          action: "USER_CREATED",
          entityType: "User",
          entityId: created.id,
          summary: `Admin membuat akun wilayah baru ${created.username} (${created.wilayah}) atas nama ${created.namaKetua}.`,
          metadata: {
            targetUsername: created.username,
            wilayah: created.wilayah,
            namaKetua: created.namaKetua,
          },
          ipAddress: actor.ipAddress,
          userAgent: actor.userAgent,
        },
        tx
      );
    }

    return created;
  });
}

export async function updateRtAccount(
  id: string,
  input: UpdateRtUserInput,
  actor?: ActorContext
) {
  return prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        role: true,
        namaKetua: true,
        wilayah: true,
        noHp: true,
        isActive: true,
      },
    });

    if (!target || target.role !== "RT_RW") {
      throw new Error("Akun RT/RW tidak ditemukan.");
    }

    const passwordReset = Boolean(input.newPassword && input.newPassword.trim().length > 0);
    const statusChanged =
      input.isActive !== undefined && input.isActive !== target.isActive;
    const shouldRevokeSessions = passwordReset || input.isActive === false;

    const updated = await tx.user.update({
      where: { id },
      data: {
        ...(input.namaKetua !== undefined ? { namaKetua: input.namaKetua.trim() } : {}),
        ...(input.wilayah !== undefined ? { wilayah: input.wilayah.trim() } : {}),
        ...(input.noHp !== undefined ? { noHp: input.noHp?.trim() || null } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(passwordReset
          ? { passwordHash: await hashPassword(input.newPassword!.trim()) }
          : {}),
        ...(shouldRevokeSessions ? { tokenVersion: { increment: 1 } } : {}),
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
        _count: {
          select: { proposals: true },
        },
      },
    });

    if (actor) {
      if (passwordReset) {
        await writeAuditLog(
          {
            actorId: actor.userId,
            actorName: actor.username,
            actorRole: actor.role,
            action: "PASSWORD_RESET",
            entityType: "User",
            entityId: target.id,
            summary: `Admin melakukan reset password akun wilayah ${target.username} dan mencabut sesi lama.`,
            metadata: { targetUsername: target.username },
            ipAddress: actor.ipAddress,
            userAgent: actor.userAgent,
          },
          tx
        );
      }

      if (statusChanged) {
        await writeAuditLog(
          {
            actorId: actor.userId,
            actorName: actor.username,
            actorRole: actor.role,
            action: "USER_STATUS_CHANGED",
            entityType: "User",
            entityId: target.id,
            summary: `Admin mengubah status akun ${target.username} menjadi ${
              updated.isActive ? "Aktif" : "Nonaktif"
            }.`,
            metadata: {
              before: { isActive: target.isActive },
              after: { isActive: updated.isActive },
            },
            ipAddress: actor.ipAddress,
            userAgent: actor.userAgent,
          },
          tx
        );
      }

      const profileChanged =
        (input.namaKetua !== undefined && input.namaKetua.trim() !== target.namaKetua) ||
        (input.wilayah !== undefined && input.wilayah.trim() !== target.wilayah) ||
        (input.noHp !== undefined && (input.noHp?.trim() || null) !== target.noHp);

      if (profileChanged) {
        await writeAuditLog(
          {
            actorId: actor.userId,
            actorName: actor.username,
            actorRole: actor.role,
            action: "USER_UPDATED",
            entityType: "User",
            entityId: target.id,
            summary: `Admin memperbarui data pengurus ${target.username} (${target.namaKetua} -> ${updated.namaKetua}).`,
            metadata: {
              before: {
                namaKetua: target.namaKetua,
                wilayah: target.wilayah,
                noHp: target.noHp,
              },
              after: {
                namaKetua: updated.namaKetua,
                wilayah: updated.wilayah,
                noHp: updated.noHp,
              },
            },
            ipAddress: actor.ipAddress,
            userAgent: actor.userAgent,
          },
          tx
        );
      }
    }

    return updated;
  });
}

export async function deleteRtAccount(id: string, actor?: ActorContext) {
  const deletedResult = await prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        role: true,
        wilayah: true,
        namaKetua: true,
        proposals: {
          select: {
            id: true,
            photos: {
              select: {
                cloudinaryPublicId: true,
              },
            },
          },
        },
      },
    });

    if (!target || target.role !== "RT_RW") {
      throw new Error("Akun RT/RW tidak ditemukan.");
    }

    const proposalCount = target.proposals.length;
    const cloudinaryPublicIds = Array.from(
      new Set(
        target.proposals.flatMap((p) =>
          p.photos.map((photo) => photo.cloudinaryPublicId)
        )
      )
    );

    await tx.user.delete({
      where: { id: target.id },
    });

    if (actor) {
      await writeAuditLog(
        {
          actorId: actor.userId,
          actorName: actor.username,
          actorRole: actor.role,
          action: "USER_DELETED",
          entityType: "User",
          entityId: target.id,
          summary: `Admin menghapus akun wilayah ${target.username} (${target.wilayah}, ${target.namaKetua})${
            proposalCount > 0
              ? ` beserta ${proposalCount} usulan dan ${cloudinaryPublicIds.length} foto dokumentasi`
              : ""
          }.`,
          metadata: {
            targetUsername: target.username,
            wilayah: target.wilayah,
            namaKetua: target.namaKetua,
            deletedProposalCount: proposalCount,
            deletedPhotoCount: cloudinaryPublicIds.length,
          },
          ipAddress: actor.ipAddress,
          userAgent: actor.userAgent,
        },
        tx
      );
    }

    return {
      username: target.username,
      deletedProposalCount: proposalCount,
      cloudinaryPublicIds,
    };
  });

  if (deletedResult.cloudinaryPublicIds.length > 0) {
    await Promise.allSettled(
      deletedResult.cloudinaryPublicIds.map((publicId) =>
        deleteCloudinaryImage(publicId)
      )
    );
  }

  return {
    username: deletedResult.username,
    deletedProposalCount: deletedResult.deletedProposalCount,
    deletedPhotoCount: deletedResult.cloudinaryPublicIds.length,
  };
}
