import { addHours } from "date-fns";
import type { Prisma, ServiceType, VehicleType } from "@prisma/client";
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
  coverPhoto: string;
  homeCityName: string;
  homeCitySlug: string;
  operatingCityNames: string[];
  driverName: string;
  yearsExperience: number;
  withDriverDailyRate: number | null;
  selfDriveDailyRate: number | null;
  lowestDailyRate: number | null;
  currency: string;
  createdAt: Date;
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

  const where: Prisma.VehicleWhereInput = {
    isListed: true,
    driverProfile: {
      isRemoved: false,
      isProfileComplete: true,
      ...(filters.cityId
        ? { serviceCities: { some: { cityId: filters.cityId } } }
        : {}),
    },
    ...(filters.vehicleType ? { vehicleType: filters.vehicleType } : {}),
    ...(filters.serviceType
      ? { offeredService: { in: [filters.serviceType, "BOTH"] } }
      : {}),
    ...(filters.seats ? { seats: { gte: filters.seats } } : {}),
    ...(filters.q
      ? {
          OR: [
            { make: { contains: filters.q, mode: "insensitive" } },
            { model: { contains: filters.q, mode: "insensitive" } },
            {
              driverProfile: {
                homeCity: { name: { contains: filters.q, mode: "insensitive" } },
              },
            },
          ],
        }
      : {}),
  };

  if (
    filters.startTime &&
    filters.endTime &&
    filters.endTime > filters.startTime
  ) {
    const blockedEnd = addHours(filters.endTime, settings.bufferHours);
    where.bookings = {
      none: {
        status: { in: ["CONFIRMED", "IN_PROGRESS"] },
        startTime: { lt: blockedEnd },
        blockedUntil: { gt: filters.startTime },
      },
    };
    where.blocks = {
      none: {
        startTime: { lt: filters.endTime },
        endTime: { gt: filters.startTime },
      },
    };
  }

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
    const offersWithDriver =
      v.offeredService === "WITH_DRIVER" || v.offeredService === "BOTH";
    const offersSelfDrive =
      v.offeredService === "WITHOUT_DRIVER" || v.offeredService === "BOTH";

    const [withDriverRate, selfDriveRate] = await Promise.all([
      offersWithDriver
        ? resolveEffectivePrice(db, v.id, v.vehicleType, "WITH_DRIVER")
        : Promise.resolve(null),
      offersSelfDrive
        ? resolveEffectivePrice(db, v.id, v.vehicleType, "WITHOUT_DRIVER")
        : Promise.resolve(null),
    ]);

    const withDriverDailyRate = withDriverRate
      ? Number(withDriverRate.dailyRate.toFixed(2))
      : null;
    const selfDriveDailyRate = selfDriveRate
      ? Number(selfDriveRate.dailyRate.toFixed(2))
      : null;

    const availableRates = [withDriverDailyRate, selfDriveDailyRate].filter(
      (r): r is number => r !== null
    );
    const lowestDailyRate =
      availableRates.length > 0 ? Math.min(...availableRates) : null;

    // Price range filter based on selected service or lowest available daily rate
    const filterRate =
      filters.serviceType === "WITH_DRIVER"
        ? withDriverDailyRate
        : filters.serviceType === "WITHOUT_DRIVER"
        ? selfDriveDailyRate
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
      lowestDailyRate,
      currency: settings.currency,
      createdAt: v.createdAt,
    });
  }

  const sort = filters.sort ?? "recommended";
  enriched.sort((a, b) => {
    if (sort === "price_asc") {
      return (
        (a.lowestDailyRate ?? Number.MAX_SAFE_INTEGER) -
        (b.lowestDailyRate ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sort === "price_desc") {
      return (b.lowestDailyRate ?? 0) - (a.lowestDailyRate ?? 0);
    }
    if (sort === "newest") {
      return b.createdAt.getTime() - a.createdAt.getTime();
    }
    // recommended: experience desc, then price asc
    if (b.yearsExperience !== a.yearsExperience) {
      return b.yearsExperience - a.yearsExperience;
    }
    return (
      (a.lowestDailyRate ?? Number.MAX_SAFE_INTEGER) -
      (b.lowestDailyRate ?? Number.MAX_SAFE_INTEGER)
    );
  });

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startIdx = (page - 1) * pageSize;
  const items = enriched.slice(startIdx, startIdx + pageSize);

  return { items, total, page, pageSize, totalPages };
}
