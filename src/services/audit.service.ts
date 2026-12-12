import type { AuditAction, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface WriteAuditLogInput {
  actorId?: string | null;
  actorName: string;
  actorRole: string;
  action: AuditAction;
  entityType: "Auth" | "Proposal" | "User" | "Export";
  entityId?: string | null;
  summary: string;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function writeAuditLog(
  input: WriteAuditLogInput,
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma;
  return client.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      actorName: input.actorName,
      actorRole: input.actorRole,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      summary: input.summary,
      metadata: input.metadata ?? undefined,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    },
  });
}

export async function listAuditLogs(filters?: {
  page?: number;
  limit?: number;
  action?: string;
  search?: string;
}) {
  const page = Math.max(1, filters?.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters?.limit ?? 20));
  const action = filters?.action?.trim();
  const search = filters?.search?.trim();

  const where: Prisma.AuditLogWhereInput = {};

  if (action && action !== "ALL") {
    where.action = action as AuditAction;
  }

  if (search) {
    where.OR = [
      { actorName: { contains: search, mode: "insensitive" } },
      { summary: { contains: search, mode: "insensitive" } },
      { entityId: { contains: search, mode: "insensitive" } },
    ];
  }

  const [items, totalItems] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  return {
    items,
    meta: {
      page,
      limit,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}
