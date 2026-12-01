import { addHours } from "date-fns";
import type { Prisma, ServiceType, VehicleType } from "@prisma/client";
import { getVehicleServiceTypes } from "@/lib/services-catalog";
import { getSettings, type DbClient } from "./settings";
import { resolveEffectivePrice } from "./pricing";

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

  const vehicles = await db.vehicle.findMany({
    where,
    include: {
      driverProfile: {
        include: {
          homeCity: true,
          serviceCities: { include: { city: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const enriched: CatalogVehicleItem[] = [];

  for (const v of vehicles) {
    const enabledServices = getVehicleServiceTypes(v);
    const [withDriverRate, selfDriveRate, airportRate, weddingRate] =
      await Promise.all([
        enabledServices.includes("WITH_DRIVER")
          ? resolveEffectivePrice(db, v.id, v.vehicleType, "WITH_DRIVER")
          : Promise.resolve(null),
        enabledServices.includes("WITHOUT_DRIVER")
          ? resolveEffectivePrice(db, v.id, v.vehicleType, "WITHOUT_DRIVER")
          : Promise.resolve(null),
        enabledServices.includes("AIRPORT_TRANSFER")
          ? resolveEffectivePrice(db, v.id, v.vehicleType, "AIRPORT_TRANSFER")
          : Promise.resolve(null),
        enabledServices.includes("WEDDING_EVENT")
          ? resolveEffectivePrice(db, v.id, v.vehicleType, "WEDDING_EVENT")
          : Promise.resolve(null),
      ]);

    const withDriverDailyRate = withDriverRate
      ? Number(withDriverRate.dailyRate.toFixed(2))
      : null;
    const selfDriveDailyRate = selfDriveRate
      ? Number(selfDriveRate.dailyRate.toFixed(2))
      : null;
    const airportTransferBaseRate = airportRate
      ? Number(airportRate.dailyRate.toFixed(2))
      : null;
    const weddingEventPackageRate = weddingRate
      ? Number(weddingRate.dailyRate.toFixed(2))
      : null;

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
