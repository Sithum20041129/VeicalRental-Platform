import type { Prisma } from "@prisma/client";
import type { DbClient } from "./settings";

export async function recordAuditLog(
  db: DbClient,
  entry: {
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    meta?: Record<string, unknown>;
  }
): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: entry.actorId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      meta: (entry.meta ?? {}) as Prisma.InputJsonValue,
    },
  });
}
