import { addHours } from "date-fns";
import type { Prisma, ServiceType, VehicleType } from "@prisma/client";
import { getSettings, type DbClient } from "./settings";
import {
  calculateServicePrice,
  estimateRoadDistanceKm,
  getCachedGlobalPricing,
} from "./pricing";

export interface RecommendedVehicle {
  id: string;
  slug: string;
  make: string;
  model: string;
  year: number;
  vehicleType: VehicleType;
  seats: number;
  transmission: string;
  hasAC: boolean;
  kmPerLiter: number;
  coverPhoto: string;
  homeCityName: string;
  driverName: string;
  yearsExperience: number;
  sameType: boolean;
  dailyRate: number;
  hourlyRate: number;
  totalPrice: number;
  currency: string;
}

/**
 * Finds alternative vehicles that pass ALL checks for the exact trip inputs (§9.8 & BKG-06):
 * - Same vehicleType first, then others
 * - Within each group: total price asc, tie-break driver yearsExperience desc
 * - Capped at 24 candidates, returning top `limit` (default 6)
 */
export async function getRecommendations(
  db: DbClient,
  params: {
    excludeVehicleId: string;
    originalVehicleType: VehicleType;
    serviceType: ServiceType;
    startCityId: string;
    endCityId: string;
    startTime: Date;
    endTime: Date;
    currentUserId?: string;
    limit?: number;
  }
): Promise<{ items: RecommendedVehicle[]; totalMatching: number }> {
  const settings = await getSettings(db);
  const now = new Date();
  const minStart = addHours(now, settings.minLeadTimeHours);

  if (
    params.endTime.getTime() <= params.startTime.getTime() ||
    params.startTime.getTime() < minStart.getTime()
  ) {
    return { items: [], totalMatching: 0 };
  }

  const durationMs = params.endTime.getTime() - params.startTime.getTime();
  if (durationMs > settings.maxTripDays * 24 * 3_600_000) {
    return { items: [], totalMatching: 0 };
  }

  const requestedBlockedUntil = addHours(params.endTime, settings.bufferHours);
  const serviceWhere: Prisma.VehicleWhereInput =
    params.serviceType === "WITH_DRIVER" ||
    params.serviceType === "WITHOUT_DRIVER"
      ? {
          OR: [
            { serviceTypes: { has: params.serviceType } },
            {
              AND: [
                { serviceTypes: { isEmpty: true } },
                { offeredService: { in: [params.serviceType, "BOTH"] } },
              ],
            },
          ],
        }
      : { serviceTypes: { has: params.serviceType } };

  const [candidates, startCity, endCity, globalRates] = await Promise.all([
    db.vehicle.findMany({
      where: {
        id: { not: params.excludeVehicleId },
        isListed: true,
        ...serviceWhere,
        driverProfile: {
          isRemoved: false,
          isProfileComplete: true,
          ...(params.currentUserId
            ? { userId: { not: params.currentUserId } }
            : {}),
          AND: [
            { serviceCities: { some: { cityId: params.startCityId } } },
            { serviceCities: { some: { cityId: params.endCityId } } },
          ],
          bookings: {
            none: {
              status: { in: ["CONFIRMED", "IN_PROGRESS"] },
              startTime: { lt: requestedBlockedUntil },
              blockedUntil: { gt: params.startTime },
            },
          },
        },
        blocks: {
          none: {
            startTime: { lt: params.endTime },
            endTime: { gt: params.startTime },
          },
        },
      },
      select: {
        id: true,
        slug: true,
        make: true,
        model: true,
        year: true,
        vehicleType: true,
        seats: true,
        transmission: true,
        hasAC: true,
        kmPerLiter: true,
        photos: true,
        pricing: {
          where: { serviceType: params.serviceType },
          select: { hourlyRate: true, dailyRate: true },
        },
        driverProfile: {
          select: {
            displayName: true,
            yearsExperience: true,
            homeCity: { select: { name: true } },
          },
        },
      },
      take: 48,
    }),
    db.city.findUnique({
      where: { id: params.startCityId },
      select: { lat: true, lng: true },
    }),
    db.city.findUnique({
      where: { id: params.endCityId },
      select: { lat: true, lng: true },
    }),
    getCachedGlobalPricing(db),
  ]);

  const globalRateMap = new Map<
    string,
    { hourlyRate: string; dailyRate: string }
  >();
  for (const g of globalRates) {
    globalRateMap.set(`${g.vehicleType}:${g.serviceType}`, {
      hourlyRate: g.hourlyRate,
      dailyRate: g.dailyRate,
    });
  }

  const distanceKm = estimateRoadDistanceKm(startCity, endCity);
  const priced: RecommendedVehicle[] = [];
  for (const v of candidates) {
    const driverOverride = v.pricing[0];
    const resolved = driverOverride
      ? {
          hourlyRate: driverOverride.hourlyRate.toString(),
          dailyRate: driverOverride.dailyRate.toString(),
        }
      : globalRateMap.get(`${v.vehicleType}:${params.serviceType}`);
    if (!resolved) continue;

    const quote = calculateServicePrice(params.serviceType, {
      startTime: params.startTime,
      endTime: params.endTime,
      hourlyRate: resolved.hourlyRate,
      dailyRate: resolved.dailyRate,
      distanceKm,
    });

    priced.push({
      id: v.id,
      slug: v.slug,
      make: v.make,
      model: v.model,
      year: v.year,
      vehicleType: v.vehicleType,
      seats: v.seats,
      transmission: v.transmission,
      hasAC: v.hasAC,
      kmPerLiter: v.kmPerLiter,
      coverPhoto: v.photos[0] ?? "/images/car-placeholder.svg",
      homeCityName: v.driverProfile.homeCity?.name ?? "Sri Lanka",
      driverName: v.driverProfile.displayName ?? "Verified Driver",
      yearsExperience: v.driverProfile.yearsExperience ?? 0,
      sameType: v.vehicleType === params.originalVehicleType,
      dailyRate: Number(quote.appliedDailyRate.toFixed(2)),
      hourlyRate: Number(quote.appliedHourlyRate.toFixed(2)),
      totalPrice: Number(quote.totalPrice.toFixed(2)),
      currency: settings.currency,
    });
  }

  priced.sort((a, b) => {
    if (a.sameType !== b.sameType) return a.sameType ? -1 : 1;
    if (a.totalPrice !== b.totalPrice) return a.totalPrice - b.totalPrice;
    return b.yearsExperience - a.yearsExperience;
  });

  const capped = priced.slice(0, 24);
  const limit = params.limit ?? 6;
  return {
    items: capped.slice(0, limit),
    totalMatching: capped.length,
  };
}
