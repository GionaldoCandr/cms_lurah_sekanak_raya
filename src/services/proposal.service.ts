import { Prisma, type ProposalStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { UploadedPhotoInput } from "@/lib/validations/proposal.schema";
import { writeAuditLog } from "./audit.service";
import type { ActorContext } from "./user.service";

export interface PublicStatsSummary {
  totalWilayah: number;
  totalUsulan: number;
  terverifikasi: number;
  menunggu: number;
  revisi: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

function buildPaginationMeta(page: number, limit: number, totalItems: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export async function getPublicProposalStats(): Promise<PublicStatsSummary> {
  try {
    const [totalWilayah, grouped] = await Promise.all([
      prisma.user.count({
        where: { role: "RT_RW", isActive: true },
      }),
      prisma.proposal.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

    const counts: Record<ProposalStatus, number> = {
      MENUNGGU_VERIFIKASI: 0,
      DITERIMA: 0,
      PERLU_REVISI: 0,
    };

    for (const row of grouped) {
      counts[row.status] = row._count._all;
    }

    const totalUsulan = counts.MENUNGGU_VERIFIKASI + counts.DITERIMA + counts.PERLU_REVISI;

    return {
      totalWilayah,
      totalUsulan,
      terverifikasi: counts.DITERIMA,
      menunggu: counts.MENUNGGU_VERIFIKASI,
      revisi: counts.PERLU_REVISI,
    };
  } catch {
    return {
      totalWilayah: 0,
      totalUsulan: 0,
      terverifikasi: 0,
      menunggu: 0,
      revisi: 0,
    };
  }
}

export async function getProposalsForUser(
  userId: string,
  options?: { page?: number; limit?: number; status?: string; search?: string }
) {
  const page = Math.max(1, options?.page ?? 1);
  const limit = Math.min(100, Math.max(1, options?.limit ?? 10));
  const status = options?.status?.trim();
  const search = options?.search?.trim();

  const where: Prisma.ProposalWhereInput = { userId };

  if (
    status === "MENUNGGU_VERIFIKASI" ||
    status === "DITERIMA" ||
    status === "PERLU_REVISI"
  ) {
    where.status = status;
  }

  if (search) {
    where.OR = [
      { nomorRegister: { contains: search, mode: "insensitive" } },
      { judul: { contains: search, mode: "insensitive" } },
      { alamatLokasi: { contains: search, mode: "insensitive" } },
      { volumeSatuan: { contains: search, mode: "insensitive" } },
      { dimensi: { contains: search, mode: "insensitive" } },
      { kategori: { contains: search, mode: "insensitive" } },
    ];
  }

  const [proposals, totalItems, statusCounts] = await Promise.all([
    prisma.proposal.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            wilayah: true,
            namaKetua: true,
          },
        },
        photos: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
      },
    }),
    prisma.proposal.count({ where }),
    prisma.proposal.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    }),
  ]);

  const counts: Record<ProposalStatus, number> = {
    MENUNGGU_VERIFIKASI: 0,
    DITERIMA: 0,
    PERLU_REVISI: 0,
  };
  for (const row of statusCounts) {
    counts[row.status] = row._count._all;
  }

  const summary = {
    total: counts.MENUNGGU_VERIFIKASI + counts.DITERIMA + counts.PERLU_REVISI,
    diterima: counts.DITERIMA,
    menunggu: counts.MENUNGGU_VERIFIKASI,
    revisi: counts.PERLU_REVISI,
  };

  return {
    proposals,
    meta: buildPaginationMeta(page, limit, totalItems),
    summary,
  };
}

function buildAdminProposalWhere(filters?: {
  search?: string;
  status?: string;
  wilayahUsername?: string;
  tahun?: string;
  dateFrom?: string;
  dateTo?: string;
}): Prisma.ProposalWhereInput {
  const search = filters?.search?.trim();
  const status = filters?.status?.trim();
  const wilayahUsername = filters?.wilayahUsername?.trim();
  const tahun = filters?.tahun?.trim();
  const dateFrom = filters?.dateFrom?.trim();
  const dateTo = filters?.dateTo?.trim();

  const where: Prisma.ProposalWhereInput = {};

  if (
    status === "MENUNGGU_VERIFIKASI" ||
    status === "DITERIMA" ||
    status === "PERLU_REVISI"
  ) {
    where.status = status;
  }

  if (tahun && tahun !== "ALL") {
    const parsedYear = Number.parseInt(tahun, 10);
    if (!Number.isNaN(parsedYear) && parsedYear >= 2020 && parsedYear <= 2100) {
      where.tahunAnggaran = parsedYear;
    }
  }

  if (dateFrom || dateTo) {
    const createdAtFilter: Prisma.DateTimeFilter = {};
    if (dateFrom) {
      const start = new Date(`${dateFrom}T00:00:00.000Z`);
      if (!Number.isNaN(start.getTime())) createdAtFilter.gte = start;
    }
    if (dateTo) {
      const end = new Date(`${dateTo}T23:59:59.999Z`);
      if (!Number.isNaN(end.getTime())) createdAtFilter.lte = end;
    }
    if (createdAtFilter.gte || createdAtFilter.lte) {
      where.createdAt = createdAtFilter;
    }
  }

  if (wilayahUsername && wilayahUsername !== "ALL") {
    where.user = {
      usernameNormalized: wilayahUsername.toLowerCase(),
    };
  }

  if (search) {
    where.OR = [
      { nomorRegister: { contains: search, mode: "insensitive" } },
      { judul: { contains: search, mode: "insensitive" } },
      { alamatLokasi: { contains: search, mode: "insensitive" } },
      { volumeSatuan: { contains: search, mode: "insensitive" } },
      { dimensi: { contains: search, mode: "insensitive" } },
      { kategori: { contains: search, mode: "insensitive" } },
      { user: { username: { contains: search, mode: "insensitive" } } },
      { user: { wilayah: { contains: search, mode: "insensitive" } } },
      { user: { namaKetua: { contains: search, mode: "insensitive" } } },
    ];
  }

  return where;
}

export async function listAvailableProposalYears(): Promise<number[]> {
  const currentYear = new Date().getFullYear();
  try {
    const rows = await prisma.proposal.findMany({
      distinct: ["tahunAnggaran"],
      select: { tahunAnggaran: true },
      orderBy: { tahunAnggaran: "desc" },
    });
    const set = new Set<number>([currentYear, ...rows.map((r) => r.tahunAnggaran)]);
    return Array.from(set).sort((a, b) => b - a);
  } catch {
    return [currentYear];
  }
}

export async function listProposalsForAdmin(filters?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  wilayahUsername?: string;
  tahun?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  const page = Math.max(1, filters?.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters?.limit ?? 15));
  const where = buildAdminProposalWhere(filters);

  const [proposals, totalItems] = await prisma.$transaction([
    prisma.proposal.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            wilayah: true,
            namaKetua: true,
            noHp: true,
          },
        },
        photos: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
      },
    }),
    prisma.proposal.count({ where }),
  ]);

  return {
    proposals,
    meta: buildPaginationMeta(page, limit, totalItems),
  };
}

export async function listProposalsForExport(filters?: {
  search?: string;
  wilayahUsername?: string;
  tahun?: string;
  dateFrom?: string;
  dateTo?: string;
}) {
  // Penjaga default: jika parameter tahun tidak dikirim, kunci ke tahun berjalan
  const effectiveYear =
    filters?.tahun !== undefined
      ? filters.tahun
      : String(new Date().getFullYear());

  const where = buildAdminProposalWhere({
    search: filters?.search,
    status: "DITERIMA",
    wilayahUsername: filters?.wilayahUsername,
    tahun: effectiveYear,
    dateFrom: filters?.dateFrom,
    dateTo: filters?.dateTo,
  });
  return prisma.proposal.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          wilayah: true,
          namaKetua: true,
          noHp: true,
        },
      },
      photos: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      },
    },
  });
}

export async function getAdminMonitoringOverview() {
  const [rtUsers, statusGroups, recentProposals] = await Promise.all([
    prisma.user.findMany({
      where: { role: "RT_RW" },
      orderBy: { username: "asc" },
      select: {
        id: true,
        username: true,
        wilayah: true,
        namaKetua: true,
        noHp: true,
        isActive: true,
        proposals: {
          select: {
            id: true,
            status: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    prisma.proposal.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.proposal.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            wilayah: true,
            namaKetua: true,
          },
        },
      },
    }),
  ]);

  const rtParticipation = rtUsers.map((rt) => {
    const count = rt.proposals.length;
    const acceptedCount = rt.proposals.filter((p) => p.status === "DITERIMA").length;
    return {
      id: rt.id,
      username: rt.username,
      wilayah: rt.wilayah,
      namaKetua: rt.namaKetua,
      noHp: rt.noHp,
      isActive: rt.isActive,
      hasSubmitted: count > 0,
      proposalCount: count,
      acceptedCount,
      lastSubmittedAt: rt.proposals[0]?.createdAt ?? null,
    };
  });

  const activeRtList = rtParticipation.filter((rt) => rt.isActive);
  const submittedRtCount = activeRtList.filter((rt) => rt.hasSubmitted).length;
  const pendingRtCount = activeRtList.length - submittedRtCount;

  const counts: Record<ProposalStatus, number> = {
    MENUNGGU_VERIFIKASI: 0,
    DITERIMA: 0,
    PERLU_REVISI: 0,
  };
  for (const row of statusGroups) {
    counts[row.status] = row._count._all;
  }

  const stats = {
    totalProposals:
      counts.MENUNGGU_VERIFIKASI + counts.DITERIMA + counts.PERLU_REVISI,
    diterimaCount: counts.DITERIMA,
    menungguCount: counts.MENUNGGU_VERIFIKASI,
    revisiCount: counts.PERLU_REVISI,
    totalRtCount: activeRtList.length,
    submittedRtCount,
    pendingRtCount,
  };

  return {
    stats,
    rtParticipation,
    recentProposals,
  };
}

export interface CreateProposalPayload {
  userId: string;
  judul: string;
  kategori: string;
  alamatLokasi: string;
  volumeSatuan: string;
  dimensi: string;
  deskripsi: string;
  primaryPhoto: UploadedPhotoInput;
  extraPhotos?: UploadedPhotoInput[];
}

export async function createProposalWithRegisterNumber(
  data: CreateProposalPayload,
  actor?: ActorContext
) {
  const year = new Date().getFullYear();
  const prefix = `REG-${year}-`;

  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const latest = await tx.proposal.findFirst({
          where: { nomorRegister: { startsWith: prefix } },
          orderBy: { nomorRegister: "desc" },
          select: { nomorRegister: true },
        });

        let nextSeq = 1;
        if (latest?.nomorRegister) {
          const suffix = latest.nomorRegister.slice(prefix.length);
          const parsed = Number.parseInt(suffix, 10);
          if (!Number.isNaN(parsed) && parsed > 0) {
            nextSeq = parsed + 1;
          }
        }

        const nomorRegister = `${prefix}${String(nextSeq).padStart(3, "0")}`;

        const photoRows = [
          {
            cloudinaryPublicId: data.primaryPhoto.cloudinaryPublicId,
            secureUrl: data.primaryPhoto.secureUrl,
            fileName: data.primaryPhoto.fileName,
            mimeType: data.primaryPhoto.mimeType,
            bytes: data.primaryPhoto.bytes,
            width: data.primaryPhoto.width ?? null,
            height: data.primaryPhoto.height ?? null,
            isPrimary: true,
          },
          ...(data.extraPhotos ?? []).map((photo) => ({
            cloudinaryPublicId: photo.cloudinaryPublicId,
            secureUrl: photo.secureUrl,
            fileName: photo.fileName,
            mimeType: photo.mimeType,
            bytes: photo.bytes,
            width: photo.width ?? null,
            height: photo.height ?? null,
            isPrimary: false,
          })),
        ];

        const created = await tx.proposal.create({
          data: {
            nomorRegister,
            tahunAnggaran: year,
            judul: data.judul,
            kategori: data.kategori,
            alamatLokasi: data.alamatLokasi,
            volumeSatuan: data.volumeSatuan,
            dimensi: data.dimensi,
            deskripsi: data.deskripsi,
            status: "MENUNGGU_VERIFIKASI",
            userId: data.userId,
            photos: {
              create: photoRows,
            },
          },
          include: {
            user: {
              select: {
                id: true,
                username: true,
                wilayah: true,
                namaKetua: true,
              },
            },
            photos: {
              orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
            },
          },
        });

        if (actor) {
          await writeAuditLog(
            {
              actorId: actor.userId,
              actorName: actor.username,
              actorRole: actor.role,
              action: "PROPOSAL_CREATED",
              entityType: "Proposal",
              entityId: created.id,
              summary: `${actor.username} mengirim usulan baru ${created.nomorRegister}: "${created.judul}".`,
              metadata: {
                nomorRegister: created.nomorRegister,
                kategori: created.kategori,
                photoCount: created.photos.length,
              },
              ipAddress: actor.ipAddress,
              userAgent: actor.userAgent,
            },
            tx
          );
        }

        return created;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        attempt < 3
      ) {
        continue;
      }
      throw error;
    }
  }

  throw new Error("Gagal menerbitkan nomor register usulan secara unik.");
}

export interface ReviseProposalPayload {
  judul: string;
  kategori: string;
  alamatLokasi: string;
  volumeSatuan: string;
  dimensi: string;
  deskripsi: string;
  replacePrimaryPhoto?: UploadedPhotoInput | null;
  addExtraPhotos?: UploadedPhotoInput[];
  removePhotoIds?: string[];
}

export async function reviseProposalByRt(
  id: string,
  userId: string,
  input: ReviseProposalPayload,
  actor?: ActorContext
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.proposal.findUnique({
      where: { id },
      include: {
        photos: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
      },
    });

    if (!existing) {
      throw new Error("Usulan tidak ditemukan.");
    }

    if (existing.userId !== userId) {
      throw new Error("Anda tidak memiliki izin mengubah usulan wilayah lain.");
    }

    if (existing.status !== "PERLU_REVISI") {
      throw new Error(
        "Usulan ini tidak dalam status Perlu Revisi sehingga tidak dapat diubah."
      );
    }

    const obsoleteCloudinaryIds: string[] = [];

    // 1. Remove selected extra (non-primary) photos
    const removeSet = new Set(input.removePhotoIds ?? []);
    if (removeSet.size > 0) {
      const toRemove = existing.photos.filter(
        (photo) => removeSet.has(photo.id) && !photo.isPrimary
      );
      if (toRemove.length > 0) {
        await tx.proposalPhoto.deleteMany({
          where: {
            id: { in: toRemove.map((p) => p.id) },
            proposalId: existing.id,
          },
        });
        for (const p of toRemove) {
          obsoleteCloudinaryIds.push(p.cloudinaryPublicId);
        }
      }
    }

    // 2. Replace primary photo if requested
    if (input.replacePrimaryPhoto) {
      const oldPrimaryPhotos = existing.photos.filter((p) => p.isPrimary);
      if (oldPrimaryPhotos.length > 0) {
        await tx.proposalPhoto.deleteMany({
          where: { id: { in: oldPrimaryPhotos.map((p) => p.id) } },
        });
        for (const old of oldPrimaryPhotos) {
          obsoleteCloudinaryIds.push(old.cloudinaryPublicId);
        }
      }

      await tx.proposalPhoto.create({
        data: {
          proposalId: existing.id,
          cloudinaryPublicId: input.replacePrimaryPhoto.cloudinaryPublicId,
          secureUrl: input.replacePrimaryPhoto.secureUrl,
          fileName: input.replacePrimaryPhoto.fileName,
          mimeType: input.replacePrimaryPhoto.mimeType,
          bytes: input.replacePrimaryPhoto.bytes,
          width: input.replacePrimaryPhoto.width ?? null,
          height: input.replacePrimaryPhoto.height ?? null,
          isPrimary: true,
        },
      });
    }

    // 3. Add optional extra photos
    if (input.addExtraPhotos && input.addExtraPhotos.length > 0) {
      await tx.proposalPhoto.createMany({
        data: input.addExtraPhotos.map((photo) => ({
          proposalId: existing.id,
          cloudinaryPublicId: photo.cloudinaryPublicId,
          secureUrl: photo.secureUrl,
          fileName: photo.fileName,
          mimeType: photo.mimeType,
          bytes: photo.bytes,
          width: photo.width ?? null,
          height: photo.height ?? null,
          isPrimary: false,
        })),
      });
    }

    const totalPhotosAfter = await tx.proposalPhoto.count({
      where: { proposalId: existing.id },
    });

    if (totalPhotosAfter === 0) {
      throw new Error("PENTING: Wajib memiliki minimal 1 Foto Lokasi Usulan.");
    }

    const updated = await tx.proposal.update({
      where: { id: existing.id },
      data: {
        judul: input.judul,
        kategori: input.kategori,
        alamatLokasi: input.alamatLokasi,
        volumeSatuan: input.volumeSatuan,
        dimensi: input.dimensi,
        deskripsi: input.deskripsi,
        status: "MENUNGGU_VERIFIKASI",
        revisedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            wilayah: true,
            namaKetua: true,
          },
        },
        photos: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
      },
    });

    if (actor) {
      await writeAuditLog(
        {
          actorId: actor.userId,
          actorName: actor.username,
          actorRole: actor.role,
          action: "PROPOSAL_REVISED",
          entityType: "Proposal",
          entityId: updated.id,
          summary: `${actor.username} mengirim ulang revisi usulan ${updated.nomorRegister}.`,
          metadata: {
            nomorRegister: updated.nomorRegister,
            replacedPrimaryPhoto: Boolean(input.replacePrimaryPhoto),
            addedPhotos: input.addExtraPhotos?.length ?? 0,
            removedPhotos: obsoleteCloudinaryIds.length,
          },
          ipAddress: actor.ipAddress,
          userAgent: actor.userAgent,
        },
        tx
      );
    }

    return { proposal: updated, obsoleteCloudinaryIds };
  });
}

export async function verifyProposalById(
  id: string,
  input: { status: ProposalStatus; catatanAdmin?: string | null },
  actor?: ActorContext
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.proposal.findUnique({
      where: { id },
      select: { id: true, nomorRegister: true, status: true, catatanAdmin: true },
    });

    if (!existing) {
      throw new Error("Berkas usulan tidak ditemukan.");
    }

    const nextCatatan = input.catatanAdmin?.trim() || null;

    const updated = await tx.proposal.update({
      where: { id },
      data: {
        status: input.status,
        catatanAdmin: nextCatatan,
        verifiedAt: new Date(),
        verifiedById: actor?.userId ?? null,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            wilayah: true,
            namaKetua: true,
          },
        },
        photos: {
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
      },
    });

    if (actor) {
      await writeAuditLog(
        {
          actorId: actor.userId,
          actorName: actor.username,
          actorRole: actor.role,
          action: "PROPOSAL_VERIFIED",
          entityType: "Proposal",
          entityId: updated.id,
          summary: `Admin ${actor.username} mengubah status ${updated.nomorRegister} dari ${existing.status} menjadi ${updated.status}.`,
          metadata: {
            nomorRegister: updated.nomorRegister,
            before: { status: existing.status, catatanAdmin: existing.catatanAdmin },
            after: { status: updated.status, catatanAdmin: nextCatatan },
          },
          ipAddress: actor.ipAddress,
          userAgent: actor.userAgent,
        },
        tx
      );
    }

    return updated;
  });
}

export async function getProposalById(id: string) {
  return prisma.proposal.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          wilayah: true,
          namaKetua: true,
          noHp: true,
        },
      },
      photos: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      },
    },
  });
}
