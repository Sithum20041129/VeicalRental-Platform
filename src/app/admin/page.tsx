import Link from "next/link";
import { subDays, subHours } from "date-fns";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { getAnalytics } from "@/server/services/analytics";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookingStatusBadge } from "@/components/ui/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requirePageRole(["ADMIN"], "/admin");
  const now = new Date();
  const [
    settings,
    analytics,
    pendingPricing,
    overdueBookings,
    recentBookings,
    activeVehicles,
    globalPrices,
  ] = await Promise.all([
    getSettings(prisma),
    getAnalytics(prisma, { from: subDays(now, 30), to: now }),
    prisma.pricingRequest.count({ where: { status: "PENDING" } }),
    prisma.booking.findMany({
      where: {
        status: { in: ["CONFIRMED", "IN_PROGRESS"] },
        endTime: { lt: subHours(now, 24) },
      },
      select: { id: true, bookingNumber: true },
    }),
    prisma.booking.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { name: true } },
        vehicle: { select: { make: true, model: true, year: true } },
        startCity: { select: { name: true } },
        endCity: { select: { name: true } },
      },
    }),
    prisma.vehicle.findMany({
      where: {
        isListed: true,
        driverProfile: { isRemoved: false, isProfileComplete: true },
      },
      select: { vehicleType: true, offeredService: true },
    }),
    prisma.globalPricing.findMany(),
  ]);

  // Flag missing global prices for active vehicle combos (PRC-02)
  const priceSet = new Set(
    globalPrices.map((p) => `${p.vehicleType}:${p.serviceType}`)
  );
  const missingPriceCombos = new Set<string>();
  for (const v of activeVehicles) {
    if (v.offeredService === "WITH_DRIVER" || v.offeredService === "BOTH") {
      if (!priceSet.has(`${v.vehicleType}:WITH_DRIVER`)) {
        missingPriceCombos.add(`${v.vehicleType} (With Driver)`);
      }
    }
    if (v.offeredService === "WITHOUT_DRIVER" || v.offeredService === "BOTH") {
      if (!priceSet.has(`${v.vehicleType}:WITHOUT_DRIVER`)) {
        missingPriceCombos.add(`${v.vehicleType} (Self-Drive)`);
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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
              Realized revenue (30d)
            </p>
            <p className="mt-2 font-mono text-xl font-medium tabular-nums text-primary">
              {formatCurrency(analytics.realizedRevenue, settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Needs your attention */}
      {(pendingPricing > 0 ||
        overdueBookings.length > 0 ||
        missingPriceCombos.size > 0) && (
        <Card className="border-warning-border bg-warning-bg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-ink">
              <AlertTriangle
                className="h-4 w-4 text-warning"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>Needs your attention</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm text-ink">
            {pendingPricing > 0 && (
              <div className="flex items-center justify-between gap-4">
                <span>
                  <span className="font-mono font-medium tabular-nums">
                    {pendingPricing}
                  </span>{" "}
                  driver pricing request(s) waiting for review
                </span>
                <Link
                  href="/admin/pricing?tab=requests"
                  className="shrink-0 font-medium text-primary hover:underline"
                >
                  Review
                </Link>
              </div>
            )}
            {missingPriceCombos.size > 0 && (
              <div className="flex items-center justify-between gap-4 text-danger">
                <span>
                  Missing global prices for:{" "}
                  {Array.from(missingPriceCombos).join(", ")}
                </span>
                <Link
                  href="/admin/pricing"
                  className="shrink-0 font-medium hover:underline"
                >
                  Set prices
                </Link>
              </div>
            )}
            {overdueBookings.length > 0 && (
              <div className="flex items-center justify-between gap-4">
                <span>
                  <span className="font-mono font-medium tabular-nums">
                    {overdueBookings.length}
                  </span>{" "}
                  booking(s) past end time + 24h without completion:{" "}
                  <span className="font-mono text-xs">
                    {overdueBookings.map((b) => b.bookingNumber).join(", ")}
                  </span>
                </span>
                <Link
                  href="/admin/bookings"
                  className="shrink-0 font-medium text-primary hover:underline"
                >
                  Review
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recent Bookings */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent bookings</CardTitle>
          <Link
            href="/admin/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <span>All bookings</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {recentBookings.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">
              No bookings recorded yet
            </p>
          ) : (
            <div className="divide-y divide-border">
              {recentBookings.map((b) => (
                <Link
                  key={b.id}
                  href={`/admin/bookings/${b.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 transition-colors duration-150 ease-smooth hover:bg-raised/60"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      <span className="font-mono text-xs text-ink-muted">
                        {b.bookingNumber}
                      </span>{" "}
                      · {b.customer.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {b.vehicle.year} {b.vehicle.make} {b.vehicle.model} ·{" "}
                      {b.startCity.name} → {b.endCity.name} ·{" "}
                      {formatBusinessDateTime(b.startTime, settings.timezone)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <BookingStatusBadge status={b.status} />
                    <span className="font-mono text-sm font-medium tabular-nums text-ink">
                      {formatCurrency(b.totalPrice.toString(), b.currency)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
