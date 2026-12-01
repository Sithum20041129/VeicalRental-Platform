import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import {
  AdminCitiesClient,
  type AdminCityRow,
} from "@/components/admin/admin-cities-client";

export const dynamic = "force-dynamic";

export default async function AdminCitiesPage() {
  await requirePageRole(["ADMIN"], "/admin/cities");

  const [cities, driverCounts, bookingCounts] = await Promise.all([
    prisma.city.findMany({ orderBy: { name: "asc" } }),
    prisma.driverServiceCity.groupBy({
      by: ["cityId"],
      where: {
        driverProfile: {
          isRemoved: false,
          isProfileComplete: true,
        },
      },
      _count: { _all: true },
    }),
    prisma.booking.groupBy({
      by: ["startCityId", "status"],
      _count: { _all: true },
    }),
  ]);

  const driverMap = new Map<string, number>();
  for (const row of driverCounts) {
    driverMap.set(row.cityId, row._count._all);
  }

  const bookingMap = new Map<
    string,
    { CONFIRMED: number; IN_PROGRESS: number; COMPLETED: number; CANCELLED: number }
  >();
  for (const row of bookingCounts) {
    const entry = bookingMap.get(row.startCityId) ?? {
      CONFIRMED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    entry[row.status] = row._count._all;
    bookingMap.set(row.startCityId, entry);
  }

  const rows: AdminCityRow[] = cities.map((c) => {
    const counts = bookingMap.get(c.id) ?? {
      CONFIRMED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      region: c.region,
      isActive: c.isActive,
      activeDrivers: driverMap.get(c.id) ?? 0,
      confirmedOrders: counts.CONFIRMED,
      inProgressOrders: counts.IN_PROGRESS,
      completedOrders: counts.COMPLETED,
      cancelledOrders: counts.CANCELLED,
    };
  });

  return <AdminCitiesClient cities={rows} />;
}
