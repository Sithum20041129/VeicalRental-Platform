import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import type { DbClient } from "./settings";
import { recordAuditLog } from "./audit";
import { syncRoleToClerk } from "@/server/auth/clerk-sync";

export interface DriverRemovalPreCheck {
  driverProfileId: string;
  driverName: string;
  blockingBookings: Array<{
    id: string;
    bookingNumber: string;
    status: string;
    startTime: Date;
    endTime: Date;
    customerName: string;
  }>;
  canRemove: boolean;
}

export async function checkDriverRemoval(
  db: DbClient,
  driverProfileId: string
): Promise<DriverRemovalPreCheck> {
  const driver = await db.driverProfile.findUniqueOrThrow({
    where: { id: driverProfileId },
    include: { user: { select: { name: true } } },
  });

  const blockingBookings = await db.booking.findMany({
    where: {
      driverProfileId,
      status: { in: ["CONFIRMED", "IN_PROGRESS"] },
      endTime: { gte: new Date(Date.now() - 24 * 3_600_000) },
    },
    include: {
      customer: { select: { name: true } },
    },
    orderBy: { startTime: "asc" },
  });

  return {
    driverProfileId,
    driverName: driver.displayName ?? driver.user.name,
    blockingBookings: blockingBookings.map((b) => ({
      id: b.id,
      bookingNumber: b.bookingNumber,
      status: b.status,
      startTime: b.startTime,
      endTime: b.endTime,
      customerName: b.customer.name,
    })),
    canRemove: blockingBookings.length === 0,
  };
}

export async function removeDriverSoft(
  db: typeof prisma | Prisma.TransactionClient,
  driverProfileId: string,
  adminUserId: string
): Promise<{ ok: boolean; error?: string; blockingCount?: number }> {
  const preCheck = await checkDriverRemoval(db, driverProfileId);
  if (!preCheck.canRemove) {
    return {
      ok: false,
      error: `Cannot remove driver while ${preCheck.blockingBookings.length} active or upcoming booking(s) exist. Cancel those bookings first.`,
      blockingCount: preCheck.blockingBookings.length,
    };
  }

  const profile = await db.driverProfile.findUniqueOrThrow({
    where: { id: driverProfileId },
    select: { userId: true },
  });

  await db.driverProfile.update({
    where: { id: driverProfileId },
    data: { isRemoved: true, removedAt: new Date() },
  });

  await db.vehicle.updateMany({
    where: { driverProfileId },
    data: { isListed: false },
  });

  const updatedUser = await db.user.update({
    where: { id: profile.userId },
    data: { role: "CUSTOMER" },
    select: { clerkId: true },
  });
  await syncRoleToClerk(updatedUser.clerkId, "CUSTOMER");

  await recordAuditLog(db, {
    actorId: adminUserId,
    action: "DRIVER_REMOVED",
    entityType: "DriverProfile",
    entityId: driverProfileId,
    meta: { userId: profile.userId },
  });

  return { ok: true };
}

export async function restoreDriver(
  db: DbClient,
  driverProfileId: string,
  adminUserId: string
): Promise<void> {
  const profile = await db.driverProfile.findUniqueOrThrow({
    where: { id: driverProfileId },
    select: { userId: true },
  });

  await db.driverProfile.update({
    where: { id: driverProfileId },
    data: { isRemoved: false, removedAt: null },
  });

  const updatedUser = await db.user.update({
    where: { id: profile.userId },
    data: { role: "DRIVER" },
    select: { clerkId: true },
  });
  await syncRoleToClerk(updatedUser.clerkId, "DRIVER");

  await recordAuditLog(db, {
    actorId: adminUserId,
    action: "DRIVER_RESTORED",
    entityType: "DriverProfile",
    entityId: driverProfileId,
    meta: { userId: profile.userId },
  });
}

export async function promoteUserToDriver(
  db: DbClient,
  targetUserId: string,
  adminUserId: string
): Promise<{ driverProfileId: string; userEmail: string; userName: string }> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: targetUserId },
  });

  if (user.role === "ADMIN") {
    throw new Error("Cannot change an Admin user into a Driver.");
  }

  await db.user.update({
    where: { id: targetUserId },
    data: { role: "DRIVER" },
  });
  await syncRoleToClerk(user.clerkId, "DRIVER");

  const existing = await db.driverProfile.findUnique({
    where: { userId: targetUserId },
  });

  const profile = existing
    ? await db.driverProfile.update({
        where: { id: existing.id },
        data: { isRemoved: false, removedAt: null },
      })
    : await db.driverProfile.create({
        data: {
          userId: targetUserId,
          onboardingStep: 1,
          isProfileComplete: false,
        },
      });

  await recordAuditLog(db, {
    actorId: adminUserId,
    action: "ROLE_CHANGED",
    entityType: "User",
    entityId: targetUserId,
    meta: { newRole: "DRIVER", driverProfileId: profile.id },
  });

  return {
    driverProfileId: profile.id,
    userEmail: user.email,
    userName: user.name,
  };
}
