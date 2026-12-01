import { addHours } from "date-fns";
import Decimal from "decimal.js";
import { Prisma, type Booking, type BookingStatus, type Role, type ServiceType } from "@prisma/client";
import { getSettings, type DbClient } from "./settings";
import { runTripChecks, type TripFailure } from "./availability";
import {
  estimateRoadDistanceKm,
  resolveAndCalculatePrice,
} from "./pricing";
import { recordAuditLog } from "./audit";

export class BookingRejectedError extends Error {
  readonly failures: TripFailure[];
  constructor(failures: TripFailure[]) {
    super(failures[0]?.message ?? "Booking validation failed");
    this.name = "BookingRejectedError";
    this.failures = failures;
  }
}

export class BookingConflictError extends Error {
  constructor(message = "Sorry, this vehicle was just booked by someone else.") {
    super(message);
    this.name = "BookingConflictError";
  }
}

export class BookingRuleError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "BookingRuleError";
    this.code = code;
  }
}

function isPgExclusionViolation(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2004" || err.code === "P2010") {
      const msg = String(err.message);
      if (msg.includes("23P01") || msg.includes("no_overlapping_vehicle_bookings")) {
        return true;
      }
    }
    const metaCode = (err.meta as { code?: string } | undefined)?.code;
    if (metaCode === "23P01") return true;
  }
  const message = err instanceof Error ? err.message : String(err);
  return (
    message.includes("23P01") ||
    message.includes("no_overlapping_vehicle_bookings")
  );
}

/**
 * Pure state-machine validator for §5.6 Booking Lifecycle.
 */
export function canTransitionBooking(
  from: BookingStatus,
  to: BookingStatus,
  actorRole: Role
): boolean {
  if (from === "CONFIRMED" && to === "IN_PROGRESS") {
    return actorRole === "DRIVER" || actorRole === "ADMIN";
  }
  if (from === "IN_PROGRESS" && to === "COMPLETED") {
    return actorRole === "DRIVER" || actorRole === "ADMIN";
  }
  if (from === "CONFIRMED" && to === "CANCELLED") {
    return actorRole === "CUSTOMER" || actorRole === "ADMIN";
  }
  if (from === "IN_PROGRESS" && to === "CANCELLED") {
    return actorRole === "ADMIN";
  }
  return false;
}

export function isWithinCustomerCancellationWindow(
  startTime: Date,
  now: Date,
  cancellationWindowHours: number
): boolean {
  const cutoffMs = startTime.getTime() - cancellationWindowHours * 3_600_000;
  return now.getTime() <= cutoffMs;
}

export async function nextBookingNumber(tx: Prisma.TransactionClient): Promise<string> {
  await tx.$executeRaw`CREATE SEQUENCE IF NOT EXISTS booking_number_seq START WITH 1 INCREMENT BY 1`;
  const rows = await tx.$queryRaw<Array<{ nextval: bigint }>>`
    SELECT nextval('booking_number_seq') AS nextval
  `;
  const seq = Number(rows[0]?.nextval ?? 1);
  const year = new Date().getUTCFullYear();
  return `BK-${year}-${String(seq).padStart(6, "0")}`;
}

export interface CreateBookingServiceInput {
  vehicleId: string;
  serviceType: ServiceType;
  startCityId: string;
  endCityId: string;
  startTime: Date;
  endTime: Date;
  customerNote?: string;
  licenseNumber?: string;
  licensePhotoUrl?: string;
}

export async function createBooking(
  db: Prisma.TransactionClient | import("@prisma/client").PrismaClient,
  input: CreateBookingServiceInput,
  user: {
    id: string;
    emailVerifiedAt: Date | null;
    licenseNumber: string | null;
    licensePhotoUrl: string | null;
  }
): Promise<Booking> {
  if (!user.emailVerifiedAt) {
    throw new BookingRuleError(
      "EMAIL_NOT_VERIFIED",
      "Please verify your email address before confirming a booking."
    );
  }

  const runTx = async (tx: Prisma.TransactionClient): Promise<Booking> => {
    // 1. Lock vehicle and driver profile rows to serialize concurrent attempts
    // across all vehicles owned by the same driver.
    const locked = await tx.$queryRaw<Array<{ id: string; driverProfileId: string }>>`
      SELECT id, "driverProfileId" FROM "Vehicle" WHERE id = ${input.vehicleId} FOR UPDATE
    `;
    if (locked.length === 0) {
      throw new BookingRejectedError([
        { code: "VEHICLE_UNAVAILABLE", message: "Vehicle not found." },
      ]);
    }
    await tx.$queryRaw`
      SELECT id FROM "DriverProfile" WHERE id = ${locked[0].driverProfileId} FOR UPDATE
    `;

    const settings = await getSettings(tx);

    // Self-drive licence check (A7 + §18 Q3)
    if (input.serviceType === "WITHOUT_DRIVER" && settings.requireLicenseForSelfDrive) {
      const effectiveLicenseNum = input.licenseNumber?.trim() || user.licenseNumber;
      const effectiveLicensePhoto =
        input.licensePhotoUrl?.trim() || user.licensePhotoUrl;

      if (!effectiveLicenseNum || !effectiveLicensePhoto) {
        throw new BookingRuleError(
          "LICENSE_REQUIRED",
          "Please provide your driving licence number and photo before booking a self-drive vehicle."
        );
      }

      if (input.licenseNumber || input.licensePhotoUrl) {
        await tx.user.update({
          where: { id: user.id },
          data: {
            licenseNumber: effectiveLicenseNum,
            licensePhotoUrl: effectiveLicensePhoto,
          },
        });
      }
    }

    // 2. Re-run ALL trip checks server-side
    const check = await runTripChecks(tx, input, { currentUserId: user.id });
    if (!check.valid) {
      throw new BookingRejectedError(check.failures);
    }

    const [vehicle, startCity, endCity] = await Promise.all([
      tx.vehicle.findUniqueOrThrow({
        where: { id: input.vehicleId },
        select: { id: true, vehicleType: true, driverProfileId: true },
      }),
      tx.city.findUnique({
        where: { id: input.startCityId },
        select: { lat: true, lng: true },
      }),
      tx.city.findUnique({
        where: { id: input.endCityId },
        select: { lat: true, lng: true },
      }),
    ]);

    const distanceKm = estimateRoadDistanceKm(startCity, endCity);
    const price = await resolveAndCalculatePrice(tx, {
      vehicleId: vehicle.id,
      vehicleType: vehicle.vehicleType,
      serviceType: input.serviceType,
      startTime: input.startTime,
      endTime: input.endTime,
      currency: settings.currency,
      distanceKm,
    });

    if (!price) {
      throw new BookingRejectedError([
        {
          code: "PRICING_UNAVAILABLE",
          message: "Pricing is unavailable for this vehicle.",
        },
      ]);
    }

    const commissionRate = new Decimal(settings.commissionRate).toDecimalPlaces(
      4,
      Decimal.ROUND_HALF_UP
    );
    const commissionAmount = price.totalPrice
      .mul(commissionRate)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    const bookingNumber = await nextBookingNumber(tx);
    const blockedUntil = addHours(input.endTime, settings.bufferHours);

    try {
      return await tx.booking.create({
        data: {
          bookingNumber,
          customerId: user.id,
          vehicleId: vehicle.id,
          driverProfileId: vehicle.driverProfileId,
          serviceType: input.serviceType,
          startCityId: input.startCityId,
          endCityId: input.endCityId,
          startTime: input.startTime,
          endTime: input.endTime,
          blockedUntil,
          billableDays: price.billableDays,
          billableHours: price.billableHours,
          appliedDailyRate: price.appliedDailyRate.toFixed(2),
          appliedHourlyRate: price.appliedHourlyRate.toFixed(2),
          rateSource: price.rateSource,
          totalPrice: price.totalPrice.toFixed(2),
          currency: price.currency,
          commissionRate: commissionRate.toFixed(4),
          commissionAmount: commissionAmount.toFixed(2),
          status: "CONFIRMED",
          paymentStatus: "UNPAID",
          customerNote: input.customerNote || null,
        },
      });
    } catch (err) {
      if (isPgExclusionViolation(err)) {
        throw new BookingConflictError();
      }
      throw err;
    }
  };

  if ("$transaction" in db) {
    return db.$transaction(runTx);
  }
  return runTx(db);
}

export async function cancelBookingByCustomer(
  db: DbClient,
  bookingId: string,
  userId: string,
  reason?: string
): Promise<Booking> {
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.customerId !== userId) {
    throw new BookingRuleError("NOT_FOUND", "Booking not found.");
  }

  if (!canTransitionBooking(booking.status, "CANCELLED", "CUSTOMER")) {
    throw new BookingRuleError(
      "INVALID_TRANSITION",
      "Only upcoming confirmed bookings can be cancelled."
    );
  }

  const settings = await getSettings(db);
  const now = new Date();
  if (
    !isWithinCustomerCancellationWindow(
      booking.startTime,
      now,
      settings.cancellationWindowHours
    )
  ) {
    throw new BookingRuleError(
      "CANCELLATION_WINDOW_PASSED",
      `Bookings can only be cancelled at least ${settings.cancellationWindowHours} hours before pickup.`
    );
  }

  return db.booking.update({
    where: { id: booking.id },
    data: {
      status: "CANCELLED",
      cancelledAt: now,
      cancelledBy: "CUSTOMER",
      cancelReason: reason?.trim() || "Cancelled by customer",
    },
  });
}

export async function cancelBookingByAdmin(
  db: DbClient,
  bookingId: string,
  adminUserId: string,
  reason: string
): Promise<Booking> {
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking) {
    throw new BookingRuleError("NOT_FOUND", "Booking not found.");
  }

  if (!canTransitionBooking(booking.status, "CANCELLED", "ADMIN")) {
    throw new BookingRuleError(
      "INVALID_TRANSITION",
      `Cannot cancel a booking with status ${booking.status}.`
    );
  }

  const updated = await db.booking.update({
    where: { id: booking.id },
    data: {
      status: "CANCELLED",
      cancelledAt: new Date(),
      cancelledBy: "ADMIN",
      cancelReason: reason.trim(),
    },
  });

  await recordAuditLog(db, {
    actorId: adminUserId,
    action: "BOOKING_CANCELLED",
    entityType: "Booking",
    entityId: booking.id,
    meta: { bookingNumber: booking.bookingNumber, reason: reason.trim() },
  });

  return updated;
}

export async function startTrip(
  db: DbClient,
  bookingId: string,
  actor: { userId: string; role: Role }
): Promise<Booking> {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { driver: { select: { userId: true } } },
  });

  if (!booking) {
    throw new BookingRuleError("NOT_FOUND", "Booking not found.");
  }

  if (actor.role !== "ADMIN" && booking.driver.userId !== actor.userId) {
    throw new BookingRuleError("FORBIDDEN", "You are not assigned to this trip.");
  }

  if (!canTransitionBooking(booking.status, "IN_PROGRESS", actor.role)) {
    throw new BookingRuleError(
      "INVALID_TRANSITION",
      "Only confirmed trips can be started."
    );
  }

  const now = new Date();
  // DRV-12: Driver can mark a trip Started only from start time - 1h
  if (actor.role !== "ADMIN") {
    const earliestStart = new Date(booking.startTime.getTime() - 3_600_000);
    if (now.getTime() < earliestStart.getTime()) {
      throw new BookingRuleError(
        "TOO_EARLY",
        "You can mark a trip as Started starting 1 hour before the pickup time."
      );
    }
  }

  return db.booking.update({
    where: { id: booking.id },
    data: {
      status: "IN_PROGRESS",
      startedAt: now,
    },
  });
}

export async function completeTrip(
  db: DbClient,
  bookingId: string,
  actor: { userId: string; role: Role }
): Promise<Booking> {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { driver: { select: { userId: true } } },
  });

  if (!booking) {
    throw new BookingRuleError("NOT_FOUND", "Booking not found.");
  }

  if (actor.role !== "ADMIN" && booking.driver.userId !== actor.userId) {
    throw new BookingRuleError("FORBIDDEN", "You are not assigned to this trip.");
  }

  if (!canTransitionBooking(booking.status, "COMPLETED", actor.role)) {
    throw new BookingRuleError(
      "INVALID_TRANSITION",
      "Trip must be in progress before marking it completed."
    );
  }

  const now = new Date();
  return db.booking.update({
    where: { id: booking.id },
    data: {
      status: "COMPLETED",
      completedAt: now,
      paymentStatus: "PAID",
    },
  });
}
