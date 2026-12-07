import Decimal from "decimal.js";
import type { ServiceType, VehicleType } from "@prisma/client";
import { getOrSetCache, invalidateCache } from "@/lib/ttl-cache";
import type { DbClient } from "./settings";

const GLOBAL_PRICING_CACHE_KEY = "app:global-pricing";
const GLOBAL_PRICING_TTL_MS = 60_000;

export interface CachedGlobalPricingRow {
  vehicleType: VehicleType;
  serviceType: ServiceType;
  hourlyRate: string;
  dailyRate: string;
}

export async function getCachedGlobalPricing(
  db: DbClient
): Promise<CachedGlobalPricingRow[]> {
  return getOrSetCache(
    GLOBAL_PRICING_CACHE_KEY,
    GLOBAL_PRICING_TTL_MS,
    async () => {
      const rows = await db.globalPricing.findMany({
        select: {
          vehicleType: true,
          serviceType: true,
          hourlyRate: true,
          dailyRate: true,
        },
      });
      return rows.map((r) => ({
        vehicleType: r.vehicleType,
        serviceType: r.serviceType,
        hourlyRate: r.hourlyRate.toString(),
        dailyRate: r.dailyRate.toString(),
      }));
    }
  );
}

export function invalidateGlobalPricingCache(): void {
  invalidateCache(GLOBAL_PRICING_CACHE_KEY);
}

Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export interface PriceBreakdown {
  totalHours: number;
  billableDays: number;
  billableHours: number;
  appliedDailyRate: Decimal;
  appliedHourlyRate: Decimal;
  totalPrice: Decimal;
  smartCapped: boolean;
  distanceKm?: number;
  roadDistanceFee?: Decimal;
  formulaNote?: string;
}

export interface ResolvedRate {
  hourlyRate: Decimal;
  dailyRate: Decimal;
  rateSource: "DRIVER" | "GLOBAL";
}

export interface PriceQuote extends PriceBreakdown {
  rateSource: "DRIVER" | "GLOBAL";
  currency: string;
}

/**
 * Estimates road-adjusted distance (km) between two cities using Haversine
 * formula with a 1.25x road factor. Returns at least minKm (default 25 km
 * for same-city or missing coordinates).
 */
export function estimateRoadDistanceKm(
  startCity?: { lat?: number | null; lng?: number | null } | null,
  endCity?: { lat?: number | null; lng?: number | null } | null,
  minKm = 25
): number {
  if (
    startCity?.lat == null ||
    startCity?.lng == null ||
    endCity?.lat == null ||
    endCity?.lng == null
  ) {
    return minKm;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(endCity.lat - startCity.lat);
  const dLng = toRad(endCity.lng - startCity.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(startCity.lat)) *
      Math.cos(toRad(endCity.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadKm = Math.round(R * c * 1.25);
  return Math.max(minKm, roadKm);
}

/**
 * Pure time-based price calculation (Self-Drive / Days & Hours with Daily Cap):
 * totalHours = max(1, ceil((end - start) / 1 hour))
 * days = floor(totalHours / 24)
 * remHours = totalHours % 24
 * if (remHours * hourlyRate > dailyRate) { days += 1; remHours = 0 }
 * total = days * dailyRate + remHours * hourlyRate
 */
export function calculateTripPrice(
  startTime: Date,
  endTime: Date,
  hourlyRateInput: Decimal.Value,
  dailyRateInput: Decimal.Value
): PriceBreakdown {
  const hourlyRate = new Decimal(hourlyRateInput).toDecimalPlaces(
    2,
    Decimal.ROUND_HALF_UP
  );
  const dailyRate = new Decimal(dailyRateInput).toDecimalPlaces(
    2,
    Decimal.ROUND_HALF_UP
  );

  const diffMs = endTime.getTime() - startTime.getTime();
  const rawHours = diffMs > 0 ? Math.ceil(diffMs / 3_600_000) : 1;
  const totalHours = Math.max(1, rawHours);

  let billableDays = Math.floor(totalHours / 24);
  let billableHours = totalHours % 24;
  let smartCapped = false;

  if (
    billableHours > 0 &&
    hourlyRate.mul(billableHours).greaterThan(dailyRate)
  ) {
    billableDays += 1;
    billableHours = 0;
    smartCapped = true;
  }

  const totalPrice = dailyRate
    .mul(billableDays)
    .plus(hourlyRate.mul(billableHours))
    .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  return {
    totalHours,
    billableDays,
    billableHours,
    appliedDailyRate: dailyRate,
    appliedHourlyRate: hourlyRate,
    totalPrice,
    smartCapped,
  };
}

/**
 * Programmed service-specific price calculator for all 4 platform services:
 * - WITHOUT_DRIVER: Pure time-based (days + hours with smart daily cap).
 * - WITH_DRIVER: Duration (days + hours with daily cap) + road distance fee
 *   when route distance exceeds 100 km per billed day (min 1 day allowance).
 * - AIRPORT_TRANSFER: Base transfer fee (dailyRate) + distanceKm * perKmRate (hourlyRate).
 * - WEDDING_EVENT: 8-hour event package (dailyRate) + extra hours beyond 8h * extraHourRate (hourlyRate).
 */
export function calculateServicePrice(
  serviceType: ServiceType,
  params: {
    startTime: Date;
    endTime: Date;
    hourlyRate: Decimal.Value;
    dailyRate: Decimal.Value;
    distanceKm?: number;
  }
): PriceBreakdown {
  const secondaryRate = new Decimal(params.hourlyRate).toDecimalPlaces(
    2,
    Decimal.ROUND_HALF_UP
  );
  const primaryRate = new Decimal(params.dailyRate).toDecimalPlaces(
    2,
    Decimal.ROUND_HALF_UP
  );
  const diffMs = params.endTime.getTime() - params.startTime.getTime();
  const totalHours = Math.max(1, diffMs > 0 ? Math.ceil(diffMs / 3_600_000) : 1);
  const distanceKm = Math.max(25, Math.round(params.distanceKm ?? 25));

  if (serviceType === "AIRPORT_TRANSFER") {
    const distanceCharge = secondaryRate
      .mul(distanceKm)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const totalPrice = primaryRate
      .plus(distanceCharge)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    return {
      totalHours,
      billableDays: 0,
      billableHours: distanceKm,
      appliedDailyRate: primaryRate,
      appliedHourlyRate: secondaryRate,
      totalPrice,
      smartCapped: false,
      distanceKm,
      roadDistanceFee: distanceCharge,
      formulaNote: `Base transfer fee + ${distanceKm} km × per-km rate`,
    };
  }

  if (serviceType === "WEDDING_EVENT") {
    const includedHours = 8;
    const extraHours = Math.max(0, totalHours - includedHours);
    const overtimeFee = secondaryRate
      .mul(extraHours)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const totalPrice = primaryRate
      .plus(overtimeFee)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    return {
      totalHours,
      billableDays: 1,
      billableHours: extraHours,
      appliedDailyRate: primaryRate,
      appliedHourlyRate: secondaryRate,
      totalPrice,
      smartCapped: false,
      formulaNote:
        extraHours > 0
          ? `8-hour event package + ${extraHours} extra hr(s)`
          : "8-hour event package (includes up to 8 hours)",
    };
  }

  // Base duration calculation for WITH_DRIVER and WITHOUT_DRIVER
  const base = calculateTripPrice(
    params.startTime,
    params.endTime,
    secondaryRate,
    primaryRate
  );

  if (serviceType === "WITH_DRIVER") {
    const includedKm = Math.max(1, base.billableDays) * 100;
    const extraKm = Math.max(0, distanceKm - includedKm);
    if (extraKm > 0) {
      const perExtraKm = primaryRate.div(250);
      const roadDistanceFee = perExtraKm
        .mul(extraKm)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      const totalPrice = base.totalPrice
        .plus(roadDistanceFee)
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      return {
        ...base,
        totalPrice,
        distanceKm,
        roadDistanceFee,
        formulaNote: `Duration charge + ${extraKm} km road distance above ${includedKm} km allowance`,
      };
    }
    return {
      ...base,
      distanceKm,
      roadDistanceFee: new Decimal(0),
      formulaNote: `Duration charge (includes up to ${includedKm} km route distance)`,
    };
  }

  return {
    ...base,
    formulaNote: base.smartCapped
      ? "Days & hours rental (daily cap applied)"
      : "Days & hours rental",
  };
}

/**
 * Resolves effective pricing in §5.4 order:
 * 1. Active DriverPricing override for (vehicleId, serviceType)
 * 2. Else GlobalPricing for (vehicleType, serviceType)
 * 3. Else null
 */
export async function resolveEffectivePrice(
  db: DbClient,
  vehicleId: string,
  vehicleType: VehicleType,
  serviceType: ServiceType
): Promise<ResolvedRate | null> {
  const driverOverride = await db.driverPricing.findUnique({
    where: {
      vehicleId_serviceType: {
        vehicleId,
        serviceType,
      },
    },
  });

  if (driverOverride) {
    return {
      hourlyRate: new Decimal(driverOverride.hourlyRate.toString()),
      dailyRate: new Decimal(driverOverride.dailyRate.toString()),
      rateSource: "DRIVER",
    };
  }

  const globalRate = await db.globalPricing.findUnique({
    where: {
      vehicleType_serviceType: {
        vehicleType,
        serviceType,
      },
    },
  });

  if (globalRate) {
    return {
      hourlyRate: new Decimal(globalRate.hourlyRate.toString()),
      dailyRate: new Decimal(globalRate.dailyRate.toString()),
      rateSource: "GLOBAL",
    };
  }

  return null;
}

export async function resolveAndCalculatePrice(
  db: DbClient,
  params: {
    vehicleId: string;
    vehicleType: VehicleType;
    serviceType: ServiceType;
    startTime: Date;
    endTime: Date;
    currency: string;
    distanceKm?: number;
  }
): Promise<PriceQuote | null> {
  const resolved = await resolveEffectivePrice(
    db,
    params.vehicleId,
    params.vehicleType,
    params.serviceType
  );
  if (!resolved) return null;

  const breakdown = calculateServicePrice(params.serviceType, {
    startTime: params.startTime,
    endTime: params.endTime,
    hourlyRate: resolved.hourlyRate,
    dailyRate: resolved.dailyRate,
    distanceKm: params.distanceKm,
  });

  return {
    ...breakdown,
    rateSource: resolved.rateSource,
    currency: params.currency,
  };
}
