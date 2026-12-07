import Link from "next/link";
import { format, subDays, subHours } from "date-fns";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  DollarSign,
  Download,
  MapPin,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { getAnalytics } from "@/server/services/analytics";
import { getCachedActiveCities } from "@/server/services/catalog";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { formatServiceTypeLabel } from "@/lib/services-catalog";
import { Button } from "@/components/ui/button";
import {
  AdminOverviewBookingsClient,
  type AdminOverviewBookingRow,
} from "@/components/admin/admin-overview-bookings-client";
import {
  AdminRevenueChart,
  type DailyMetricPoint,
} from "@/components/admin/admin-revenue-chart";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requirePageRole(["ADMIN"], "/admin");
  const now = new Date();
  const [
    settings,
    analytics,
    totalVehicles,
    listedVehicles,
    pendingPricingCount,
    inProgressCount,
    overdueCount,
    recentBookings,
    cities,
  ] = await Promise.all([
    getSettings(prisma),
    getAnalytics(prisma, { from: subDays(now, 30), to: now }),
    prisma.vehicle.count(),
    prisma.vehicle.count({
      where: {
        isListed: true,
        driverProfile: { isRemoved: false, isProfileComplete: true },
      },
    }),
    prisma.pricingRequest.count({ where: { status: "PENDING" } }),
    prisma.booking.count({ where: { status: "IN_PROGRESS" } }),
    prisma.booking.count({
      where: {
        status: { in: ["CONFIRMED", "IN_PROGRESS"] },
        endTime: { lt: subHours(now, 24) },
      },
    }),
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
    getCachedActiveCities(prisma),
  ]);

  // Build 14-day daily booking & revenue series from recentBookings
  const dailyMap = new Map<string, DailyMetricPoint>();
  for (let i = 13; i >= 0; i--) {
    const d = subDays(now, i);
    const key = format(d, "yyyy-MM-dd");
    dailyMap.set(key, {
      dateKey: key,
      label: format(d, "MMM d"),
      bookings: 0,
      revenue: 0,
    });
  }
  for (const b of recentBookings) {
    if (b.status === "CANCELLED") continue;
    const key = format(b.createdAt, "yyyy-MM-dd");
    const bucket = dailyMap.get(key);
    if (bucket) {
      bucket.bookings += 1;
      bucket.revenue += Number(b.totalPrice.toString());
    }
  }
  const chartData = Array.from(dailyMap.values());

  const fleetUtilizationPct =
    totalVehicles > 0 ? Math.round((listedVehicles / totalVehicles) * 100) : 0;

  const totalServiceOrders = Math.max(
    1,
    analytics.byServiceType.reduce((sum, s) => sum + s.orders, 0)
  );
  const sortedServices = [...analytics.byServiceType].sort(
    (a, b) => b.orders - a.orders
  );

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

  const hasAlerts =
    pendingPricingCount > 0 || overdueCount > 0 || inProgressCount > 0;

  return (
    <div className="space-y-6">
      {/* Structured Workspace Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-ink-muted">
            Last 30 days · {format(subDays(now, 30), "MMM d")} –{" "}
            {format(now, "MMM d, yyyy")}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Operations overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href="/api/admin/export">
              <Download className="h-4 w-4" strokeWidth={1.6} />
              <span>Export CSV</span>
            </a>
          </Button>
          <Button asChild variant="cta" size="sm">
            <Link href="/admin/pricing">
              <DollarSign className="h-4 w-4" strokeWidth={1.75} />
              <span>Manage pricing</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Layer 1: High-Signal KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          <p className="text-xs font-medium text-ink-secondary">
            Realized revenue (30d)
          </p>
          <p className="mt-2 truncate font-mono text-2xl font-semibold tabular-nums text-ink">
            {formatCurrency(analytics.realizedRevenue, settings.currency)}
          </p>
          <p className="mt-1.5 font-mono text-xs tabular-nums text-primary">
            +{formatCurrency(analytics.upcomingRevenue, settings.currency)} upcoming
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          <p className="text-xs font-medium text-ink-secondary">
            Bookings placed (30d)
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
            {analytics.ordersPlaced}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            <span className="font-mono font-medium text-emerald-700">
              {analytics.completedTrips}
            </span>{" "}
            completed ·{" "}
            <span className="font-mono font-medium text-ink-secondary">
              {analytics.cancelledTrips}
            </span>{" "}
            cancelled
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          <p className="text-xs font-medium text-ink-secondary">
            Live fleet ratio
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
              {fleetUtilizationPct}%
            </p>
            <span className="font-mono text-xs tabular-nums text-ink-muted">
              {listedVehicles}/{totalVehicles} listed
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-raised">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${fleetUtilizationPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          <p className="text-xs font-medium text-ink-secondary">
            Active drivers
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
            {analytics.activeDrivers}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            Across{" "}
            <span className="font-mono font-medium text-ink-secondary">
              {cities.length}
            </span>{" "}
            active cities
          </p>
        </div>
      </div>

      {/* Layer 2: Exception / Attention Strip */}
      {hasAlerts && (
        <div className="flex flex-wrap items-center gap-2.5">
          {inProgressCount > 0 && (
            <Link
              href="/admin/bookings?status=IN_PROGRESS"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs font-medium text-emerald-900 transition-colors hover:bg-emerald-100/70"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>
                <strong className="font-mono tabular-nums">{inProgressCount}</strong>{" "}
                trip{inProgressCount === 1 ? "" : "s"} currently on the road
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-emerald-700" strokeWidth={1.75} />
            </Link>
          )}

          {pendingPricingCount > 0 && (
            <Link
              href="/admin/pricing?tab=requests"
              className="inline-flex items-center gap-2 rounded-xl border border-warning-border bg-warning-bg px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-brand"
            >
              <Clock className="h-3.5 w-3.5 text-warning" strokeWidth={1.75} />
              <span>
                <strong className="font-mono tabular-nums">
                  {pendingPricingCount}
                </strong>{" "}
                driver rate request{pendingPricingCount === 1 ? "" : "s"} awaiting review
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
            </Link>
          )}

          {overdueCount > 0 && (
            <Link
              href="/admin/bookings"
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-2 text-xs font-medium text-red-900 transition-colors hover:bg-red-100/70"
            >
              <AlertCircle className="h-3.5 w-3.5 text-red-600" strokeWidth={1.75} />
              <span>
                <strong className="font-mono tabular-nums">{overdueCount}</strong>{" "}
                booking{overdueCount === 1 ? "" : "s"} past end time + 24h
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-red-600" strokeWidth={1.75} />
            </Link>
          )}
        </div>
      )}

      {/* Layer 3: Asymmetric Analytics Grid (Chart + Service/Route Breakdown) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <AdminRevenueChart
            data={chartData}
            currency={settings.currency}
            upcomingRevenue={analytics.upcomingRevenue}
          />
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)] xl:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Service mix</p>
              <Link
                href="/admin/analytics"
                className="text-xs font-medium text-primary hover:underline"
              >
                Full report
              </Link>
            </div>

            {sortedServices.length === 0 ? (
              <p className="mt-4 text-xs text-ink-muted">
                No bookings recorded in the last 30 days
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {sortedServices.map((s, idx) => {
                  const pct = Math.round((s.orders / totalServiceOrders) * 100);
                  return (
                    <div key={s.serviceType}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink">
                          {formatServiceTypeLabel(s.serviceType)}
                        </span>
                        <span className="font-mono tabular-nums text-ink-secondary">
                          {s.orders} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-raised">
                        <div
                          className={`h-full rounded-full ${
                            idx === 0 ? "bg-brand" : "bg-charcoal/70"
                          }`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-xs font-semibold text-ink">Top routes (30d)</p>
            {analytics.topRoutes.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">No routes yet</p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {analytics.topRoutes.slice(0, 4).map((r) => (
                  <div
                    key={r.route}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="flex items-center gap-1.5 truncate text-ink-secondary">
                      <MapPin
                        className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                        strokeWidth={1.6}
                      />
                      <span className="truncate">{r.route}</span>
                    </span>
                    <span className="ml-2 shrink-0 font-mono font-medium tabular-nums text-ink">
                      {r.orders}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Layer 4: Operational Bookings Workspace */}
      <AdminOverviewBookingsClient bookings={bookingRows} cities={cities} />
    </div>
  );
}
