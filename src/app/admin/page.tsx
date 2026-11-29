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
  const [settings, analytics, pendingPricing, overdueBookings, recentBookings, activeVehicles, globalPrices] =
    await Promise.all([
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
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          Admin Overview
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Last 30 days snapshot and operational alerts.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold text-slate-500">
              Orders placed (30d)
            </p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {analytics.ordersPlaced}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold text-slate-500">
              Completed trips
            </p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {analytics.completedTrips}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold text-slate-500">
              Active drivers
            </p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {analytics.activeDrivers}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold text-slate-500">
              Realized revenue (30d)
            </p>
            <p className="mt-1 font-heading text-xl font-extrabold text-cta">
              {formatCurrency(analytics.realizedRevenue, settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Needs your attention (§8.4) */}
      {(pendingPricing > 0 ||
        overdueBookings.length > 0 ||
        missingPriceCombos.size > 0) && (
        <Card className="border-amber-300 bg-warning-bg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-950">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Needs your attention
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-amber-950">
            {pendingPricing > 0 && (
              <div className="flex items-center justify-between">
                <span>
                  • <strong>{pendingPricing}</strong> driver pricing request(s)
                  waiting for review.
                </span>
                <Link
                  href="/admin/pricing?tab=requests"
                  className="font-bold text-primary underline"
                >
                  Review →
                </Link>
              </div>
            )}
            {missingPriceCombos.size > 0 && (
              <div className="flex items-center justify-between text-danger">
                <span>
                  • Missing global prices for:{" "}
                  {Array.from(missingPriceCombos).join(", ")}.
                </span>
                <Link href="/admin/pricing" className="font-bold underline">
                  Set prices →
                </Link>
              </div>
            )}
            {overdueBookings.length > 0 && (
              <div className="flex items-center justify-between">
                <span>
                  • <strong>{overdueBookings.length}</strong> booking(s) are past
                  end time + 24h without completion:{" "}
                  {overdueBookings.map((b) => b.bookingNumber).join(", ")}
                </span>
                <Link
                  href="/admin/bookings"
                  className="font-bold text-primary underline"
                >
                  Review →
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Recent Bookings */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Bookings</CardTitle>
          <Link
            href="/admin/bookings"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            All bookings <ArrowRight className="h-4 w-4" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {recentBookings.map((b) => (
              <Link
                key={b.id}
                href={`/admin/bookings/${b.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 hover:bg-slate-50"
              >
                <div>
                  <p className="text-sm font-bold text-ink">
                    {b.bookingNumber} · {b.customer.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {b.vehicle.year} {b.vehicle.make} {b.vehicle.model} ·{" "}
                    {b.startCity.name} → {b.endCity.name} ·{" "}
                    {formatBusinessDateTime(b.startTime, settings.timezone)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <BookingStatusBadge status={b.status} />
                  <span className="text-sm font-bold text-ink">
                    {formatCurrency(b.totalPrice.toString(), b.currency)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
