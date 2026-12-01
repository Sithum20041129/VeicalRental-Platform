import { subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { getAnalytics } from "@/server/services/analytics";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Card, CardContent } from "@/components/ui/card";
import {
  AdminOverviewBookingsClient,
  type AdminOverviewBookingRow,
} from "@/components/admin/admin-overview-bookings-client";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requirePageRole(["ADMIN"], "/admin");
  const now = new Date();
  const [settings, analytics, registeredVehicles, recentBookings, cities] =
    await Promise.all([
      getSettings(prisma),
      getAnalytics(prisma, { from: subDays(now, 30), to: now }),
      prisma.vehicle.count(),
      prisma.booking.findMany({
      take: 100,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true } },
        vehicle: { select: { make: true, model: true, year: true } },
        startCity: { select: { id: true, name: true } },
        endCity: { select: { id: true, name: true } },
      },
    }),
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  const bookingRows: AdminOverviewBookingRow[] = recentBookings.map((b) => ({
    id: b.id,
    bookingNumber: b.bookingNumber,
    status: b.status,
    customerName: b.customer.name,
    vehicleLabel: `${b.vehicle.year} ${b.vehicle.make} ${b.vehicle.model}`,
    startCityId: b.startCity.id,
    endCityId: b.endCity.id,
    startCityName: b.startCity.name,
    endCityName: b.endCity.name,
    startFormatted: formatBusinessDateTime(b.startTime, settings.timezone),
    totalFormatted: formatCurrency(b.totalPrice.toString(), b.currency),
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">
              Orders placed (30d)
            </p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
              {analytics.ordersPlaced}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">
              Completed trips
            </p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
              {analytics.completedTrips}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">
              Active drivers
            </p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
              {analytics.activeDrivers}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">
              Registered vehicles
            </p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
              {registeredVehicles}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">
              Realized revenue (30d)
            </p>
            <p className="mt-2 font-mono text-xl font-medium tabular-nums text-primary">
              {formatCurrency(analytics.realizedRevenue, settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      <AdminOverviewBookingsClient bookings={bookingRows} cities={cities} />
    </div>
  );
}
