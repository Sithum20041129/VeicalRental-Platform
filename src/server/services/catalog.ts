import { addHours } from "date-fns";
import type { Prisma, ServiceType, VehicleType } from "@prisma/client";
import { getVehicleServiceTypes } from "@/lib/services-catalog";
import { getOrSetCache, invalidateCache } from "@/lib/ttl-cache";
import { getSettings, type DbClient } from "./settings";
import { getCachedGlobalPricing } from "./pricing";

const ACTIVE_CITIES_CACHE_KEY = "app:active-cities";
const ACTIVE_CITIES_TTL_MS = 120_000;

export interface ActiveCityOption {
  id: string;
  name: string;
  slug: string;
  region: string | null;
}

export async function getCachedActiveCities(
  db: DbClient
): Promise<ActiveCityOption[]> {
  return getOrSetCache(ACTIVE_CITIES_CACHE_KEY, ACTIVE_CITIES_TTL_MS, () =>
    db.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, region: true },
    })
  );
}

export function invalidateCitiesCache(): void {
  invalidateCache(ACTIVE_CITIES_CACHE_KEY);
}

export interface CatalogFilters {
  q?: string;
  vehicleType?: VehicleType;
  serviceType?: ServiceType;
  cityId?: string;
  seats?: number;
  minPrice?: number;
  maxPrice?: number;
  startTime?: Date;
  endTime?: Date;
  sort?: "recommended" | "price_asc" | "price_desc" | "newest";
  page?: number;
  pageSize?: number;
}

export interface CatalogVehicleItem {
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
  offeredService: "WITH_DRIVER" | "WITHOUT_DRIVER" | "BOTH";
  serviceTypes: ServiceType[];
  coverPhoto: string;
  homeCityName: string;
  homeCitySlug: string;
  operatingCityNames: string[];
  driverName: string;
  yearsExperience: number;
  withDriverDailyRate: number | null;
  selfDriveDailyRate: number | null;
  airportTransferBaseRate: number | null;
  weddingEventPackageRate: number | null;
  lowestDailyRate: number | null;
  currency: string;
  createdAt: Date;
}

function buildServiceFilter(
  serviceType: ServiceType
): Prisma.VehicleWhereInput {
  if (serviceType === "WITH_DRIVER" || serviceType === "WITHOUT_DRIVER") {
    return {
      OR: [
        { serviceTypes: { has: serviceType } },
        {
          AND: [
            { serviceTypes: { isEmpty: true } },
            { offeredService: { in: [serviceType, "BOTH"] } },
          ],
        },
      ],
    };
  }
  return { serviceTypes: { has: serviceType } };
}

export async function searchVehicles(
  db: DbClient,
  filters: CatalogFilters
): Promise<{
  items: CatalogVehicleItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const settings = await getSettings(db);
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, filters.pageSize ?? 24));

  const hasDateRange =
    Boolean(filters.startTime) &&
    Boolean(filters.endTime) &&
    (filters.endTime?.getTime() ?? 0) > (filters.startTime?.getTime() ?? 0);
  const blockedEnd = hasDateRange
    ? addHours(filters.endTime!, settings.bufferHours)
    : undefined;

  const andClauses: Prisma.VehicleWhereInput[] = [];
  if (filters.serviceType) {
    andClauses.push(buildServiceFilter(filters.serviceType));
  }
  if (filters.q) {
    andClauses.push({
      OR: [
        { make: { contains: filters.q, mode: "insensitive" } },
        { model: { contains: filters.q, mode: "insensitive" } },
        {
          driverProfile: {
            homeCity: { name: { contains: filters.q, mode: "insensitive" } },
          },
        },
      ],
    });
  }

  const where: Prisma.VehicleWhereInput = {
    isListed: true,
    driverProfile: {
      isRemoved: false,
      isProfileComplete: true,
      ...(filters.cityId
        ? { serviceCities: { some: { cityId: filters.cityId } } }
        : {}),
      ...(hasDateRange && blockedEnd
        ? {
            bookings: {
              none: {
                status: { in: ["CONFIRMED", "IN_PROGRESS"] },
                startTime: { lt: blockedEnd },
                blockedUntil: { gt: filters.startTime! },
              },
            },
          }
        : {}),
    },
    ...(filters.vehicleType ? { vehicleType: filters.vehicleType } : {}),
    ...(filters.seats ? { seats: { gte: filters.seats } } : {}),
    ...(andClauses.length > 0 ? { AND: andClauses } : {}),
    ...(hasDateRange
      ? {
          blocks: {
            none: {
              startTime: { lt: filters.endTime! },
              endTime: { gt: filters.startTime! },
            },
          },
        }
      : {}),
  };

  const [vehicles, globalRates] = await Promise.all([
    db.vehicle.findMany({
      where,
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
        offeredService: true,
        serviceTypes: true,
        photos: true,
        createdAt: true,
        pricing: {
          select: {
            serviceType: true,
            dailyRate: true,
          },
        },
        driverProfile: {
          select: {
            displayName: true,
            yearsExperience: true,
            homeCity: { select: { name: true, slug: true } },
            serviceCities: {
              select: { city: { select: { name: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    getCachedGlobalPricing(db),
  ]);

  // Build O(1) lookup map for global daily rates so we do ZERO N+1 DB queries
  const globalRateMap = new Map<string, number>();
  for (const g of globalRates) {
    globalRateMap.set(
      `${g.vehicleType}:${g.serviceType}`,
      Number(Number(g.dailyRate).toFixed(2))
    );
  }

  const enriched: CatalogVehicleItem[] = [];

  for (const v of vehicles) {
    const enabledServices = getVehicleServiceTypes(v);
    const driverRateMap = new Map<ServiceType, number>();
    for (const p of v.pricing) {
      driverRateMap.set(
        p.serviceType,
        Number(Number(p.dailyRate.toString()).toFixed(2))
      );
    }

    const resolveDaily = (st: ServiceType): number | null => {
      if (!enabledServices.includes(st)) return null;
      const override = driverRateMap.get(st);
      if (override !== undefined) return override;
      const global = globalRateMap.get(`${v.vehicleType}:${st}`);
      return global !== undefined ? global : null;
    };

    const withDriverDailyRate = resolveDaily("WITH_DRIVER");
    const selfDriveDailyRate = resolveDaily("WITHOUT_DRIVER");
    const airportTransferBaseRate = resolveDaily("AIRPORT_TRANSFER");
    const weddingEventPackageRate = resolveDaily("WEDDING_EVENT");

    const availableRates = [
      withDriverDailyRate,
      selfDriveDailyRate,
      airportTransferBaseRate,
      weddingEventPackageRate,
    ].filter((r): r is number => r !== null);
    const lowestDailyRate =
      availableRates.length > 0 ? Math.min(...availableRates) : null;

    const filterRate =
      filters.serviceType === "WITH_DRIVER"
        ? withDriverDailyRate
        : filters.serviceType === "WITHOUT_DRIVER"
          ? selfDriveDailyRate
          : filters.serviceType === "AIRPORT_TRANSFER"
            ? airportTransferBaseRate
            : filters.serviceType === "WEDDING_EVENT"
              ? weddingEventPackageRate
              : lowestDailyRate;

    if (filters.minPrice !== undefined) {
      if (filterRate === null || filterRate < filters.minPrice) continue;
    }
    if (filters.maxPrice !== undefined) {
      if (filterRate === null || filterRate > filters.maxPrice) continue;
    }

    enriched.push({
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
      offeredService: v.offeredService,
      serviceTypes: enabledServices,
      coverPhoto: v.photos[0] ?? "/images/car-placeholder.svg",
      homeCityName: v.driverProfile.homeCity?.name ?? "Sri Lanka",
      homeCitySlug: v.driverProfile.homeCity?.slug ?? "colombo",
      operatingCityNames: v.driverProfile.serviceCities
        .map((sc) => sc.city.name)
        .sort(),
      driverName: v.driverProfile.displayName ?? "Verified Driver",
      yearsExperience: v.driverProfile.yearsExperience ?? 0,
      withDriverDailyRate,
      selfDriveDailyRate,
      airportTransferBaseRate,
      weddingEventPackageRate,
      lowestDailyRate,
      currency: settings.currency,
      createdAt: v.createdAt,
    });
  }

  // Sort
  const sortMode = filters.sort ?? "recommended";
  enriched.sort((a, b) => {
    if (sortMode === "price_asc") {
      return (a.lowestDailyRate ?? Infinity) - (b.lowestDailyRate ?? Infinity);
    }
    if (sortMode === "price_desc") {
      return (b.lowestDailyRate ?? 0) - (a.lowestDailyRate ?? 0);
    }
    if (sortMode === "newest") {
      return b.createdAt.getTime() - a.createdAt.getTime();
    }
    const expDiff = b.yearsExperience - a.yearsExperience;
    if (expDiff !== 0) return expDiff;
    return (a.lowestDailyRate ?? Infinity) - (b.lowestDailyRate ?? Infinity);
  });

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: enriched.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}
