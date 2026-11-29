import Decimal from "decimal.js";
import type { ServiceType, VehicleType } from "@prisma/client";
import type { DbClient } from "./settings";

export interface AnalyticsRange {
  from: Date;
  to: Date;
}

export interface AnalyticsSummary {
  ordersPlaced: number;
  completedTrips: number;
  cancelledTrips: number;
  activeDrivers: number;
  realizedRevenue: number;
  upcomingRevenue: number;
  driverPerformance: Array<{
    driverProfileId: string;
    driverName: string;
    vehicleLabel: string;
    isRemoved: boolean;
    completed: number;
    upcoming: number;
    cancelled: number;
    revenue: number;
    commission: number;
    driverEarnings: number;
  }>;
  byServiceType: Array<{
    serviceType: ServiceType;
    orders: number;
    revenue: number;
  }>;
  byVehicleType: Array<{
    vehicleType: VehicleType;
    orders: number;
    revenue: number;
  }>;
  topRoutes: Array<{
    route: string;
    orders: number;
  }>;
}

export async function getAnalytics(
  db: DbClient,
  range: AnalyticsRange
): Promise<AnalyticsSummary> {
  const [bookings, drivers] = await Promise.all([
    db.booking.findMany({
      where: {
        createdAt: { gte: range.from, lte: range.to },
      },
      include: {
        vehicle: { select: { vehicleType: true } },
        startCity: { select: { name: true } },
        endCity: { select: { name: true } },
      },
    }),
    db.driverProfile.findMany({
      include: {
        vehicles: { take: 1, select: { make: true, model: true, year: true } },
      },
    }),
  ]);

  let completedTrips = 0;
  let cancelledTrips = 0;
  let realizedRevenue = new Decimal(0);
  let upcomingRevenue = new Decimal(0);

  const driverStatsMap = new Map<
    string,
    {
      completed: number;
      upcoming: number;
      cancelled: number;
      revenue: Decimal;
      commission: Decimal;
    }
  >();

  const serviceMap = new Map<ServiceType, { orders: number; revenue: Decimal }>();
  const vehicleTypeMap = new Map<
    VehicleType,
    { orders: number; revenue: Decimal }
  >();
  const routeMap = new Map<string, number>();

  for (const b of bookings) {
    const price = new Decimal(b.totalPrice.toString());
    const comm = new Decimal(b.commissionAmount.toString());

    const dStat = driverStatsMap.get(b.driverProfileId) ?? {
      completed: 0,
      upcoming: 0,
      cancelled: 0,
      revenue: new Decimal(0),
      commission: new Decimal(0),
    };

    if (b.status === "COMPLETED") {
      completedTrips += 1;
      realizedRevenue = realizedRevenue.plus(price);
      dStat.completed += 1;
      dStat.revenue = dStat.revenue.plus(price);
      dStat.commission = dStat.commission.plus(comm);
    } else if (b.status === "CANCELLED") {
      cancelledTrips += 1;
      dStat.cancelled += 1;
    } else {
      upcomingRevenue = upcomingRevenue.plus(price);
      dStat.upcoming += 1;
    }
    driverStatsMap.set(b.driverProfileId, dStat);

    const sEntry = serviceMap.get(b.serviceType) ?? {
      orders: 0,
      revenue: new Decimal(0),
    };
    sEntry.orders += 1;
    if (b.status === "COMPLETED") sEntry.revenue = sEntry.revenue.plus(price);
    serviceMap.set(b.serviceType, sEntry);

    const vEntry = vehicleTypeMap.get(b.vehicle.vehicleType) ?? {
      orders: 0,
      revenue: new Decimal(0),
    };
    vEntry.orders += 1;
    if (b.status === "COMPLETED") vEntry.revenue = vEntry.revenue.plus(price);
    vehicleTypeMap.set(b.vehicle.vehicleType, vEntry);

    const routeKey = `${b.startCity.name} → ${b.endCity.name}`;
    routeMap.set(routeKey, (routeMap.get(routeKey) ?? 0) + 1);
  }

  const activeDrivers = drivers.filter(
    (d) => !d.isRemoved && d.isProfileComplete
  ).length;

  const driverPerformance = drivers.map((d) => {
    const stat = driverStatsMap.get(d.id) ?? {
      completed: 0,
      upcoming: 0,
      cancelled: 0,
      revenue: new Decimal(0),
      commission: new Decimal(0),
    };
    const v = d.vehicles[0];
    const driverEarnings = stat.revenue.minus(stat.commission);
    return {
      driverProfileId: d.id,
      driverName: d.displayName ?? "Incomplete Driver",
      vehicleLabel: v ? `${v.year} ${v.make} ${v.model}` : "No vehicle",
      isRemoved: d.isRemoved,
      completed: stat.completed,
      upcoming: stat.upcoming,
      cancelled: stat.cancelled,
      revenue: Number(stat.revenue.toFixed(2)),
      commission: Number(stat.commission.toFixed(2)),
      driverEarnings: Number(driverEarnings.toFixed(2)),
    };
  });

  driverPerformance.sort((a, b) => b.revenue - a.revenue);

  const byServiceType = Array.from(serviceMap.entries()).map(
    ([serviceType, val]) => ({
      serviceType,
      orders: val.orders,
      revenue: Number(val.revenue.toFixed(2)),
    })
  );

  const byVehicleType = Array.from(vehicleTypeMap.entries()).map(
    ([vehicleType, val]) => ({
      vehicleType,
      orders: val.orders,
      revenue: Number(val.revenue.toFixed(2)),
    })
  );

  const topRoutes = Array.from(routeMap.entries())
    .map(([route, orders]) => ({ route, orders }))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 6);

  return {
    ordersPlaced: bookings.length,
    completedTrips,
    cancelledTrips,
    activeDrivers,
    realizedRevenue: Number(realizedRevenue.toFixed(2)),
    upcomingRevenue: Number(upcomingRevenue.toFixed(2)),
    driverPerformance,
    byServiceType,
    byVehicleType,
    topRoutes,
  };
}
