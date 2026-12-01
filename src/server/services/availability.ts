import { OfferedService, ServiceType } from "@prisma/client";
import { addHours } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import {
  formatServiceTypeLabel,
  getVehicleServiceTypes,
} from "@/lib/services-catalog";
import { getSettings, type DbClient } from "./settings";
import {
  estimateRoadDistanceKm,
  resolveAndCalculatePrice,
  type PriceQuote,
} from "./pricing";

export type FailureCode =
  | "VEHICLE_UNAVAILABLE"
  | "OWN_VEHICLE_BOOKING"
  | "SERVICE_TYPE_MISMATCH"
  | "START_CITY_UNSUPPORTED"
  | "END_CITY_UNSUPPORTED"
  | "BELOW_MIN_NOTICE"
  | "INVALID_DATE_RANGE"
  | "EXCEEDS_MAX_DURATION"
  | "DATE_UNAVAILABLE"
  | "PRICING_UNAVAILABLE";

export interface TripFailure {
  code: FailureCode;
  message: string;
}

export interface TripCheckParams {
  vehicleId: string;
  serviceType: ServiceType;
  startCityId: string;
  endCityId: string;
  startTime: Date;
  endTime: Date;
}

export interface TripCheckResult {
  valid: boolean;
  failures: TripFailure[];
  pricing: PriceQuote | null;
  nearestFreeWindow: { startTime: string; endTime: string } | null;
}

export function isServiceOffered(
  offered: OfferedService,
  requested: ServiceType,
  serviceTypes?: ServiceType[] | null
): boolean {
  if (serviceTypes && serviceTypes.length > 0) {
    return serviceTypes.includes(requested);
  }
  if (offered === "BOTH") {
    return requested === "WITH_DRIVER" || requested === "WITHOUT_DRIVER";
  }
  return offered === requested;
}

function formatShortWindowDate(date: Date, timezone: string): string {
  return formatInTimeZone(date, timezone, "MMM d, h:mm a");
}

export async function findNearestFreeWindow(
  db: DbClient,
  vehicleId: string,
  durationMs: number,
  searchFrom: Date,
  bufferHours: number,
  driverProfileId?: string
): Promise<{ startTime: Date; endTime: Date } | null> {
  const [bookings, blocks] = await Promise.all([
    db.booking.findMany({
      where: {
        ...(driverProfileId ? { driverProfileId } : { vehicleId }),
        status: { in: ["CONFIRMED", "IN_PROGRESS"] },
        blockedUntil: { gt: searchFrom },
      },
      orderBy: { startTime: "asc" },
      select: { startTime: true, blockedUntil: true },
    }),
    db.vehicleBlock.findMany({
      where: {
        vehicleId,
        endTime: { gt: searchFrom },
      },
      orderBy: { startTime: "asc" },
      select: { startTime: true, endTime: true },
    }),
  ]);

  const busy = [
    ...bookings.map((b) => ({ start: b.startTime, end: b.blockedUntil })),
    ...blocks.map((b) => ({ start: b.startTime, end: b.endTime })),
  ].sort((a, b) => a.start.getTime() - b.start.getTime());

  let candidateStart = new Date(searchFrom.getTime());
  const bufferMs = bufferHours * 3_600_000;

  for (const slot of busy) {
    const candidateBlockedEnd = new Date(
      candidateStart.getTime() + durationMs + bufferMs
    );
    if (candidateBlockedEnd <= slot.start) {
      return {
        startTime: candidateStart,
        endTime: new Date(candidateStart.getTime() + durationMs),
      };
    }
    if (candidateStart < slot.end) {
      candidateStart = new Date(slot.end.getTime());
    }
  }

  return {
    startTime: candidateStart,
    endTime: new Date(candidateStart.getTime() + durationMs),
  };
}

/**
 * Runs ALL trip validation checks in exact §4.4 BKG-03 order:
 * 1. Service type offered
 * 2. Start city in operating cities
 * 3. End city in operating cities
 * 4. Date bounds (min notice, end > start, max duration)
 * 5. No overlap with existing CONFIRMED/IN_PROGRESS bookings or driver blocks
 * Reports ALL failures (not just the first).
 */
export async function runTripChecks(
  db: DbClient,
  input: TripCheckParams,
  options?: { currentUserId?: string; now?: Date }
): Promise<TripCheckResult> {
  const now = options?.now ?? new Date();
  const settings = await getSettings(db);
  const failures: TripFailure[] = [];

  const vehicle = await db.vehicle.findUnique({
    where: { id: input.vehicleId },
    include: {
      driverProfile: {
        include: {
          serviceCities: {
            include: { city: true },
          },
        },
      },
    },
  });

  if (
    !vehicle ||
    !vehicle.isListed ||
    vehicle.driverProfile.isRemoved ||
    !vehicle.driverProfile.isProfileComplete
  ) {
    return {
      valid: false,
      failures: [
        {
          code: "VEHICLE_UNAVAILABLE",
          message: "This vehicle is currently not accepting new bookings.",
        },
      ],
      pricing: null,
      nearestFreeWindow: null,
    };
  }

  if (
    options?.currentUserId &&
    vehicle.driverProfile.userId === options.currentUserId
  ) {
    failures.push({
      code: "OWN_VEHICLE_BOOKING",
      message: "You cannot book your own vehicle.",
    });
  }

  // 1. Service type offered
  if (
    !isServiceOffered(
      vehicle.offeredService,
      input.serviceType,
      vehicle.serviceTypes
    )
  ) {
    const offeredLabels = getVehicleServiceTypes(vehicle)
      .map((s) => formatServiceTypeLabel(s))
      .join(", ");
    const selectedLabel = formatServiceTypeLabel(input.serviceType);
    failures.push({
      code: "SERVICE_TYPE_MISMATCH",
      message: `The owner of this ${vehicle.make} ${vehicle.model} only offers ${offeredLabels}. You selected ${selectedLabel}.`,
    });
  }

  // 2 & 3. Operating cities
  const operatingCityIds = new Set(
    vehicle.driverProfile.serviceCities.map((sc) => sc.cityId)
  );
  if (vehicle.driverProfile.homeCityId) {
    operatingCityIds.add(vehicle.driverProfile.homeCityId);
  }
  const operatingCityNames = vehicle.driverProfile.serviceCities
    .map((sc) => sc.city.name)
    .sort()
    .join(", ");

  const [startCity, endCity] = await Promise.all([
    db.city.findUnique({ where: { id: input.startCityId } }),
    db.city.findUnique({ where: { id: input.endCityId } }),
  ]);

  if (!startCity || !operatingCityIds.has(input.startCityId)) {
    failures.push({
      code: "START_CITY_UNSUPPORTED",
      message: `This vehicle can't pick you up in ${startCity?.name ?? "that city"}. It operates in: ${operatingCityNames || "none configured"}.`,
    });
  }

  if (!endCity || !operatingCityIds.has(input.endCityId)) {
    failures.push({
      code: "END_CITY_UNSUPPORTED",
      message: `This vehicle doesn't travel to ${endCity?.name ?? "that city"}. It operates in: ${operatingCityNames || "none configured"}.`,
    });
  }

  // Date & notice checks
  const minStart = addHours(now, settings.minLeadTimeHours);
  const datesValidOrder = input.endTime.getTime() > input.startTime.getTime();
  if (!datesValidOrder) {
    failures.push({
      code: "INVALID_DATE_RANGE",
      message: "Return date and time must be after pickup date and time.",
    });
  }

  if (input.startTime.getTime() < minStart.getTime()) {
    failures.push({
      code: "BELOW_MIN_NOTICE",
      message: `Please choose a pickup time at least ${settings.minLeadTimeHours} hours from now.`,
    });
  }

  const maxDurationMs = settings.maxTripDays * 24 * 3_600_000;
  const durationMs = input.endTime.getTime() - input.startTime.getTime();
  if (datesValidOrder && durationMs > maxDurationMs) {
    failures.push({
      code: "EXCEEDS_MAX_DURATION",
      message: `Trips can be up to ${settings.maxTripDays} days long. For longer trips, please split into two bookings.`,
    });
  }

  // 4. Overlap with existing bookings [startTime, blockedUntil) or VehicleBlocks
  let nearestFreeWindow: { startTime: string; endTime: string } | null = null;

  if (datesValidOrder) {
    const requestedBlockedUntil = addHours(input.endTime, settings.bufferHours);
    const driverProfileId = vehicle.driverProfileId;

    const [overlappingBookings, overlappingBlocks] = await Promise.all([
      db.booking.findMany({
        where: {
          ...(driverProfileId ? { driverProfileId } : { vehicleId: vehicle.id }),
          status: { in: ["CONFIRMED", "IN_PROGRESS"] },
          startTime: { lt: requestedBlockedUntil },
          blockedUntil: { gt: input.startTime },
        },
        orderBy: { startTime: "asc" },
        select: { startTime: true, endTime: true, vehicleId: true },
      }),
      db.vehicleBlock.findMany({
        where: {
          vehicleId: vehicle.id,
          startTime: { lt: input.endTime },
          endTime: { gt: input.startTime },
        },
        orderBy: { startTime: "asc" },
        select: { startTime: true, endTime: true },
      }),
    ]);

    if (overlappingBookings.length > 0 || overlappingBlocks.length > 0) {
      const bookingConflict = overlappingBookings[0];
      const firstConflict = bookingConflict ?? overlappingBlocks[0];
      const freeSlot = await findNearestFreeWindow(
        db,
        vehicle.id,
        durationMs,
        minStart,
        settings.bufferHours,
        driverProfileId
      );
      if (freeSlot) {
        nearestFreeWindow = {
          startTime: freeSlot.startTime.toISOString(),
          endTime: freeSlot.endTime.toISOString(),
        };
      }
      const isDriverOtherVehicleConflict =
        Boolean(bookingConflict?.vehicleId) &&
        bookingConflict.vehicleId !== vehicle.id;

      const conflictText = isDriverOtherVehicleConflict
        ? `This driver is already on another trip from ${formatShortWindowDate(
            firstConflict.startTime,
            settings.timezone
          )} to ${formatShortWindowDate(
            firstConflict.endTime,
            settings.timezone
          )}, so none of their vehicles can be booked during this window.`
        : `This vehicle is already booked from ${formatShortWindowDate(
            firstConflict.startTime,
            settings.timezone
          )} to ${formatShortWindowDate(
            firstConflict.endTime,
            settings.timezone
          )}.`;

      const suggestionText = freeSlot
        ? ` Nearest free window starts ${formatShortWindowDate(
            freeSlot.startTime,
            settings.timezone
          )}.`
        : "";

      failures.push({
        code: "DATE_UNAVAILABLE",
        message: `${conflictText}${suggestionText}`,
      });
    }
  }

  // Pricing resolution
  let pricing: PriceQuote | null = null;
  if (datesValidOrder) {
    const distanceKm = estimateRoadDistanceKm(startCity, endCity);
    pricing = await resolveAndCalculatePrice(db, {
      vehicleId: vehicle.id,
      vehicleType: vehicle.vehicleType,
      serviceType: input.serviceType,
      startTime: input.startTime,
      endTime: input.endTime,
      currency: settings.currency,
      distanceKm,
    });

    if (!pricing) {
      failures.push({
        code: "PRICING_UNAVAILABLE",
        message:
          "Pricing is not yet configured for this vehicle and service option.",
      });
    }
  }

  return {
    valid: failures.length === 0,
    failures,
    pricing: failures.length === 0 ? pricing : null,
    nearestFreeWindow,
  };
}
