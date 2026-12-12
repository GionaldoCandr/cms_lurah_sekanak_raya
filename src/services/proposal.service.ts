import { AttachmentKind, Prisma, type ProposalStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface PublicStatsSummary {
  totalWilayah: number;
  totalUsulan: number;
  terverifikasi: number;
  menunggu: number;
  revisi: number;
  totalAnggaran: number;
}

export async function getPublicProposalStats(): Promise<PublicStatsSummary> {
  try {
    const [totalWilayah, grouped, budgetAgg] = await Promise.all([
      prisma.user.count({
        where: { role: "RT_RW", isActive: true },
      }),
      prisma.proposal.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.proposal.aggregate({
        _sum: { estimasiAnggaran: true },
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
      totalAnggaran: budgetAgg._sum.estimasiAnggaran ?? 0,
    };
  } catch {
    return {
      totalWilayah: 0,
      totalUsulan: 0,
      terverifikasi: 0,
      menunggu: 0,
      revisi: 0,
      totalAnggaran: 0,
    };
  }
}

export async function getProposalsForUser(userId: string) {
  const proposals = await prisma.proposal.findMany({
    where: { userId },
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
      attachments: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const summary = {
    total: proposals.length,
    diterima: proposals.filter((p) => p.status === "DITERIMA").length,
    menunggu: proposals.filter((p) => p.status === "MENUNGGU_VERIFIKASI").length,
    revisi: proposals.filter((p) => p.status === "PERLU_REVISI").length,
    totalAnggaran: proposals.reduce((sum, p) => sum + p.estimasiAnggaran, 0),
  };

  return { proposals, summary };
}

export async function listProposalsForAdmin(filters?: {
  search?: string;
  status?: string;
  wilayahUsername?: string;
}) {
  const search = filters?.search?.trim();
  const status = filters?.status?.trim();
  const wilayahUsername = filters?.wilayahUsername?.trim();

  const where: Prisma.ProposalWhereInput = {};

  if (status && status !== "ALL") {
    if (status === "MENUNGGU_VERIFIKASI" || status === "DITERIMA" || status === "PERLU_REVISI") {
      where.status = status;
    }
  }

  if (wilayahUsername && wilayahUsername !== "ALL") {
    where.user = {
      username: wilayahUsername,
    };
  }

  const items = await prisma.proposal.findMany({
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
      attachments: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!search) {
    return items;
  }

  const q = search.toLowerCase();
  return items.filter(
    (item) =>
      item.nomorRegister.toLowerCase().includes(q) ||
      item.judul.toLowerCase().includes(q) ||
      item.lokasi.toLowerCase().includes(q) ||
      item.kategori.toLowerCase().includes(q) ||
      item.user.username.toLowerCase().includes(q) ||
      item.user.wilayah.toLowerCase().includes(q) ||
      item.user.namaKetua.toLowerCase().includes(q)
  );
}

export async function getAdminMonitoringOverview() {
  const [rtUsers, allProposals] = await Promise.all([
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
            estimasiAnggaran: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    prisma.proposal.findMany({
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
    const totalBudget = rt.proposals.reduce((sum, p) => sum + p.estimasiAnggaran, 0);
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
      totalBudget,
      lastSubmittedAt: rt.proposals[0]?.createdAt ?? null,
    };
  });

  const activeRtList = rtParticipation.filter((rt) => rt.isActive);
  const submittedRtCount = activeRtList.filter((rt) => rt.hasSubmitted).length;
  const pendingRtCount = activeRtList.length - submittedRtCount;

  const stats = {
    totalProposals: allProposals.length,
    diterimaCount: allProposals.filter((p) => p.status === "DITERIMA").length,
    menungguCount: allProposals.filter((p) => p.status === "MENUNGGU_VERIFIKASI").length,
    revisiCount: allProposals.filter((p) => p.status === "PERLU_REVISI").length,
    totalBudget: allProposals.reduce((sum, p) => sum + p.estimasiAnggaran, 0),
    totalRtCount: activeRtList.length,
    submittedRtCount,
    pendingRtCount,
  };

  return {
    stats,
    rtParticipation,
    recentProposals: allProposals.slice(0, 6),
  };
}

export interface AttachmentInput {
  kind: AttachmentKind;
  fileName: string;
  filePath: string;
  fileMimeType: string;
  fileSize: number;
}

export interface CreateProposalPayload {
  userId: string;
  judul: string;
  kategori: string;
  lokasi: string;
  estimasiAnggaran: number;
  deskripsi: string;
  fileName: string;
  filePath: string;
  fileMimeType: string;
  fileSize?: number;
  fotoName: string;
  fotoPath: string;
  fotoMimeType: string;
  fotoSize?: number;
  extraAttachments?: AttachmentInput[];
}

export async function createProposalWithRegisterNumber(data: CreateProposalPayload) {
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

        const attachmentRows: AttachmentInput[] = [
          {
            kind: AttachmentKind.PROPOSAL,
            fileName: data.fileName,
            filePath: data.filePath,
            fileMimeType: data.fileMimeType,
            fileSize: data.fileSize ?? 0,
          },
          {
            kind: AttachmentKind.FOTO,
            fileName: data.fotoName,
            filePath: data.fotoPath,
            fileMimeType: data.fotoMimeType,
            fileSize: data.fotoSize ?? 0,
          },
          ...(data.extraAttachments ?? []),
        ];

        return tx.proposal.create({
          data: {
            nomorRegister,
            judul: data.judul,
            kategori: data.kategori,
            lokasi: data.lokasi,
            estimasiAnggaran: data.estimasiAnggaran,
            deskripsi: data.deskripsi,
            fileName: data.fileName,
            filePath: data.filePath,
            fileMimeType: data.fileMimeType,
            fotoName: data.fotoName,
            fotoPath: data.fotoPath,
            fotoMimeType: data.fotoMimeType,
            status: "MENUNGGU_VERIFIKASI",
            userId: data.userId,
            attachments: {
              create: attachmentRows,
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
            attachments: {
              orderBy: { createdAt: "asc" },
            },
          },
        });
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
  lokasi: string;
  estimasiAnggaran: number;
  deskripsi: string;
  replaceFile?: {
    fileName: string;
    filePath: string;
    fileMimeType: string;
    fileSize: number;
  } | null;
  replaceFoto?: {
    fileName: string;
    filePath: string;
    fileMimeType: string;
    fileSize: number;
  } | null;
  additionalFiles?: AttachmentInput[];
  removeAttachmentIds?: string[];
}

export async function reviseProposalByRt(
  id: string,
  userId: string,
  input: ReviseProposalPayload
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.proposal.findUnique({
      where: { id },
      include: {
        attachments: {
          orderBy: { createdAt: "asc" },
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

    const obsoleteDiskPaths: string[] = [];

    const removeSet = new Set(input.removeAttachmentIds ?? []);
    if (removeSet.size > 0) {
      const toRemove = existing.attachments.filter(
        (att) => removeSet.has(att.id) && att.kind === AttachmentKind.PENDUKUNG
      );
      if (toRemove.length > 0) {
        await tx.proposalAttachment.deleteMany({
          where: {
            id: { in: toRemove.map((a) => a.id) },
            proposalId: existing.id,
          },
        });
        for (const att of toRemove) {
          obsoleteDiskPaths.push(att.filePath);
        }
      }
    }

    let nextFileName = existing.fileName;
    let nextFilePath = existing.filePath;
    let nextFileMimeType = existing.fileMimeType;

    if (input.replaceFile) {
      const oldProposalAtts = existing.attachments.filter(
        (a) => a.kind === AttachmentKind.PROPOSAL
      );
      if (oldProposalAtts.length > 0) {
        await tx.proposalAttachment.deleteMany({
          where: { id: { in: oldProposalAtts.map((a) => a.id) } },
        });
      }
      if (existing.filePath) {
        obsoleteDiskPaths.push(existing.filePath);
      }

      nextFileName = input.replaceFile.fileName;
      nextFilePath = input.replaceFile.filePath;
      nextFileMimeType = input.replaceFile.fileMimeType;

      await tx.proposalAttachment.create({
        data: {
          proposalId: existing.id,
          kind: AttachmentKind.PROPOSAL,
          fileName: input.replaceFile.fileName,
          filePath: input.replaceFile.filePath,
          fileMimeType: input.replaceFile.fileMimeType,
          fileSize: input.replaceFile.fileSize,
        },
      });
    } else if (
      existing.attachments.every((a) => a.kind !== AttachmentKind.PROPOSAL) &&
      existing.filePath
    ) {
      await tx.proposalAttachment.create({
        data: {
          proposalId: existing.id,
          kind: AttachmentKind.PROPOSAL,
          fileName: existing.fileName,
          filePath: existing.filePath,
          fileMimeType: existing.fileMimeType,
          fileSize: 0,
        },
      });
    }

    let nextFotoName = existing.fotoName;
    let nextFotoPath = existing.fotoPath;
    let nextFotoMimeType = existing.fotoMimeType;

    if (input.replaceFoto) {
      const oldFotoAtts = existing.attachments.filter(
        (a) => a.kind === AttachmentKind.FOTO
      );
      if (oldFotoAtts.length > 0) {
        await tx.proposalAttachment.deleteMany({
          where: { id: { in: oldFotoAtts.map((a) => a.id) } },
        });
      }
      if (existing.fotoPath) {
        obsoleteDiskPaths.push(existing.fotoPath);
      }

      nextFotoName = input.replaceFoto.fileName;
      nextFotoPath = input.replaceFoto.filePath;
      nextFotoMimeType = input.replaceFoto.fileMimeType;

      await tx.proposalAttachment.create({
        data: {
          proposalId: existing.id,
          kind: AttachmentKind.FOTO,
          fileName: input.replaceFoto.fileName,
          filePath: input.replaceFoto.filePath,
          fileMimeType: input.replaceFoto.fileMimeType,
          fileSize: input.replaceFoto.fileSize,
        },
      });
    } else if (
      existing.attachments.every((a) => a.kind !== AttachmentKind.FOTO) &&
      existing.fotoPath &&
      existing.fotoName &&
      existing.fotoMimeType
    ) {
      await tx.proposalAttachment.create({
        data: {
          proposalId: existing.id,
          kind: AttachmentKind.FOTO,
          fileName: existing.fotoName,
          filePath: existing.fotoPath,
          fileMimeType: existing.fotoMimeType,
          fileSize: 0,
        },
      });
    }

    if (input.additionalFiles && input.additionalFiles.length > 0) {
      await tx.proposalAttachment.createMany({
        data: input.additionalFiles.map((file) => ({
          proposalId: existing.id,
          kind: file.kind,
          fileName: file.fileName,
          filePath: file.filePath,
          fileMimeType: file.fileMimeType,
          fileSize: file.fileSize,
        })),
      });
    }

    const finalAttachmentsCount = await tx.proposalAttachment.count({
      where: { proposalId: existing.id },
    });

    const hasDocAndPhoto = Boolean(
      nextFilePath && (nextFotoPath || finalAttachmentsCount >= 2)
    );
    if (!hasDocAndPhoto) {
      throw new Error(
        "PENTING: Wajib melampirkan minimal 1 berkas proposal/usulan dan 1 foto atau dokumen dokumentasi lapangan."
      );
    }

    const updated = await tx.proposal.update({
      where: { id: existing.id },
      data: {
        judul: input.judul,
        kategori: input.kategori,
        lokasi: input.lokasi,
        estimasiAnggaran: input.estimasiAnggaran,
        deskripsi: input.deskripsi,
        fileName: nextFileName,
        filePath: nextFilePath,
        fileMimeType: nextFileMimeType,
        fotoName: nextFotoName,
        fotoPath: nextFotoPath,
        fotoMimeType: nextFotoMimeType,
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
        attachments: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return { proposal: updated, obsoleteDiskPaths };
  });
}

export async function verifyProposalById(
  id: string,
  input: { status: ProposalStatus; catatanAdmin?: string | null }
) {
  return prisma.proposal.update({
    where: { id },
    data: {
      status: input.status,
      catatanAdmin: input.catatanAdmin?.trim() || null,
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
      attachments: {
        orderBy: { createdAt: "asc" },
      },
    },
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
      attachments: {
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function findProposalByStoredFilename(storedFilename: string) {
  return prisma.proposal.findFirst({
    where: {
      OR: [
        { filePath: storedFilename },
        { fotoPath: storedFilename },
        { attachments: { some: { filePath: storedFilename } } },
      ],
    },
    select: {
      id: true,
      nomorRegister: true,
      judul: true,
      userId: true,
      fileName: true,
      filePath: true,
      fileMimeType: true,
      fotoName: true,
      fotoPath: true,
      fotoMimeType: true,
      attachments: {
        where: { filePath: storedFilename },
        select: {
          fileName: true,
          filePath: true,
          fileMimeType: true,
        },
      },
    },
  });
}
