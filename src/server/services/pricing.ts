import Decimal from "decimal.js";
import type { ServiceType, VehicleType } from "@prisma/client";
import type { DbClient } from "./settings";

Decimal.set({ rounding: Decimal.ROUND_HALF_UP });

export interface PriceBreakdown {
  totalHours: number;
  billableDays: number;
  billableHours: number;
  appliedDailyRate: Decimal;
  appliedHourlyRate: Decimal;
  totalPrice: Decimal;
  smartCapped: boolean;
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
 * Pure price calculation implementing §5.5:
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
  }
): Promise<PriceQuote | null> {
  const resolved = await resolveEffectivePrice(
    db,
    params.vehicleId,
    params.vehicleType,
    params.serviceType
  );
  if (!resolved) return null;

  const breakdown = calculateTripPrice(
    params.startTime,
    params.endTime,
    resolved.hourlyRate,
    resolved.dailyRate
  );

  return {
    ...breakdown,
    rateSource: resolved.rateSource,
    currency: params.currency,
  };
}
