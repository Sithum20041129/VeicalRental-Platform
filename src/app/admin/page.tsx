import Link from "next/link";
import { subDays } from "date-fns";
import {
  BarChart3,
  Car,
  CheckCircle2,
  DollarSign,
  MapPin,
  ShoppingBag,
  Sliders,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { getAnalytics } from "@/server/services/analytics";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
    serviceType: b.serviceType,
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
      {/* Admin Command Banner */}
      <div className="flex flex-col gap-4 rounded-2xl bg-charcoal p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Platform Operations
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Admin Overview
          </h1>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Last 30 days performance, fleet coverage, and live bookings
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="cta" size="sm">
            <Link href="/admin/pricing">
              <DollarSign className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Pricing</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white"
          >
            <Link href="/admin/cities">
              <MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Cities</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white"
          >
            <Link href="/admin/services">
              <Sliders className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Services</span>
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white"
          >
            <Link href="/admin/analytics">
              <BarChart3 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Analytics</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* 5 Responsive KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                Orders (30d)
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
              {analytics.ordersPlaced}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                Completed trips
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
              {analytics.completedTrips}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                Active drivers
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-raised text-ink-secondary">
                <Users className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
              {analytics.activeDrivers}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                Registered vehicles
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-raised text-ink-secondary">
                <Car className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
              {registeredVehicles}
            </p>
          </CardContent>
        </Card>

        <Card className="col-span-2 sm:col-span-2 lg:col-span-1">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                Revenue (30d)
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-charcoal text-brand">
                <DollarSign className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 truncate font-mono text-xl font-bold tabular-nums text-primary sm:text-2xl">
              {formatCurrency(analytics.realizedRevenue, settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      <AdminOverviewBookingsClient bookings={bookingRows} cities={cities} />
    </div>
  );
}
