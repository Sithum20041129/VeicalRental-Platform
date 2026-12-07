import Link from "next/link";
import { redirect } from "next/navigation";
import { format, startOfMonth, subMonths } from "date-fns";
import Decimal from "decimal.js";
import { Car, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ListingToggle } from "@/components/driver/listing-toggle";
import {
  DriverActiveTripHero,
  DriverOverviewTrips,
} from "@/components/driver/driver-overview-trips";
import {
  DriverEarningsChart,
  type MonthlyEarningPoint,
} from "@/components/driver/driver-earnings-chart";
import {
  formatServiceTypeLabel,
  getVehicleServiceTypes,
} from "@/lib/services-catalog";
import type { DriverTripModalData } from "@/components/driver/driver-trip-modal";

export const dynamic = "force-dynamic";

export default async function DriverDashboardPage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
    include: {
      vehicles: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!profile || (!profile.isProfileComplete && user.role === "DRIVER")) {
    redirect(`/driver/onboarding/${profile?.onboardingStep ?? 1}`);
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-ink-secondary">
          No driver profile attached to this admin account.
        </CardContent>
      </Card>
    );
  }

  const now = new Date();
  const monthStart = startOfMonth(now);

  const [settings, bookings, pendingRequests] = await Promise.all([
    getSettings(prisma),
    prisma.booking.findMany({
      where: { driverProfileId: profile.id },
      include: {
        customer: { select: { name: true, phone: true, email: true } },
        startCity: { select: { name: true } },
        endCity: { select: { name: true } },
      },
      orderBy: { startTime: "asc" },
    }),
    prisma.pricingRequest.count({
      where: { vehicle: { driverProfileId: profile.id }, status: "PENDING" },
    }),
  ]);

  const upcomingTrips = bookings.filter((b) => b.status === "CONFIRMED");
  const activeTrip = bookings.find((b) => b.status === "IN_PROGRESS") ?? null;
  const nextTrip = activeTrip ?? upcomingTrips[0] ?? null;
  const completedTrips = bookings.filter((b) => b.status === "COMPLETED");
  const cancelledTrips = bookings.filter((b) => b.status === "CANCELLED");

  let totalEarnings = new Decimal(0);
  let monthEarnings = new Decimal(0);
  let upcomingPayout = new Decimal(0);

  // Prepare 6-month earnings series
  const monthlyMap = new Map<string, MonthlyEarningPoint>();
  for (let i = 5; i >= 0; i--) {
    const mDate = subMonths(monthStart, i);
    const key = format(mDate, "yyyy-MM");
    monthlyMap.set(key, {
      monthKey: key,
      label: format(mDate, "MMM"),
      trips: 0,
      earnings: 0,
      isCurrent: i === 0,
    });
  }

  for (const b of completedTrips) {
    const net = new Decimal(b.totalPrice.toString()).minus(
      b.commissionAmount.toString()
    );
    totalEarnings = totalEarnings.plus(net);
    const completedDate = b.completedAt ?? b.createdAt;
    if (completedDate >= monthStart) {
      monthEarnings = monthEarnings.plus(net);
    }
    const mBucket = monthlyMap.get(format(completedDate, "yyyy-MM"));
    if (mBucket) {
      mBucket.trips += 1;
      mBucket.earnings += Number(net.toFixed(2));
    }
  }

  for (const b of [...(activeTrip ? [activeTrip] : []), ...upcomingTrips]) {
    const net = new Decimal(b.totalPrice.toString()).minus(
      b.commissionAmount.toString()
    );
    upcomingPayout = upcomingPayout.plus(net);
  }

  const earningsSeries = Array.from(monthlyMap.values());
  const finishedTotal = completedTrips.length + cancelledTrips.length;
  const completionRate =
    finishedTotal > 0
      ? Math.round((completedTrips.length / finishedTotal) * 100)
      : 100;

  const nowMs = Date.now();
  const toModalData = (
    b: (typeof bookings)[number]
  ): DriverTripModalData => ({
    id: b.id,
    bookingNumber: b.bookingNumber,
    status: b.status,
    serviceType: b.serviceType,
    paymentStatus: b.paymentStatus,
    startCityName: b.startCity.name,
    endCityName: b.endCity.name,
    customerName: b.customer.name,
    customerPhone: b.customer.phone,
    customerEmail: b.customer.email,
    customerNote: b.customerNote,
    startFormatted: formatBusinessDateTime(b.startTime, settings.timezone),
    endFormatted: formatBusinessDateTime(b.endTime, settings.timezone),
    totalFormatted: formatCurrency(b.totalPrice.toString(), b.currency),
    payoutFormatted: formatCurrency(
      new Decimal(b.totalPrice.toString())
        .minus(b.commissionAmount.toString())
        .toFixed(2),
      b.currency
    ),
    canStartNow:
      b.status === "CONFIRMED" &&
      (user.role === "ADMIN" || nowMs >= b.startTime.getTime() - 3_600_000),
  });

  const nextTripData = nextTrip ? toModalData(nextTrip) : null;
  const upcomingAndActiveData = [
    ...(activeTrip ? [activeTrip] : []),
    ...upcomingTrips,
  ]
    .slice(0, 5)
    .map(toModalData);

  const listedCount = profile.vehicles.filter((v) => v.isListed).length;

  return (
    <div className="space-y-6">
      {/* Structured Workspace Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-ink-muted">
            {format(now, "EEEE, MMM d, yyyy")}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Driver overview
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/driver/trips">View all trips</Link>
          </Button>
          <Button asChild variant="cta" size="sm">
            <Link href="/driver/vehicle">
              <Car className="h-4 w-4" strokeWidth={1.75} />
              <span>Manage fleet</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Priority 1: Active / Next Trip Command Card */}
      <DriverActiveTripHero
        nextTrip={nextTripData}
        isNextActive={Boolean(activeTrip)}
      />

      {/* Priority 2: 4 Clean KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          <p className="text-xs font-medium text-ink-secondary">
            This month net
          </p>
          <p className="mt-2 truncate font-mono text-2xl font-semibold tabular-nums text-ink">
            {formatCurrency(monthEarnings.toFixed(2), settings.currency)}
          </p>
          <p className="mt-1.5 font-mono text-xs tabular-nums text-primary">
            +{formatCurrency(upcomingPayout.toFixed(2), settings.currency)} scheduled
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          <p className="text-xs font-medium text-ink-secondary">
            Total net earnings
          </p>
          <p className="mt-2 truncate font-mono text-2xl font-semibold tabular-nums text-ink">
            {formatCurrency(totalEarnings.toFixed(2), settings.currency)}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            Across{" "}
            <span className="font-mono font-medium text-ink-secondary">
              {completedTrips.length}
            </span>{" "}
            completed trip{completedTrips.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          <p className="text-xs font-medium text-ink-secondary">
            Upcoming trips
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
            {upcomingTrips.length + (activeTrip ? 1 : 0)}
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            {activeTrip ? "1 active on the road" : "Ready for dispatch"}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
          <p className="text-xs font-medium text-ink-secondary">
            Completion rate
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
            {completionRate}%
          </p>
          <p className="mt-1.5 text-xs text-ink-muted">
            <span className="font-mono font-medium text-ink-secondary">
              {listedCount}/{profile.vehicles.length}
            </span>{" "}
            vehicles listed
          </p>
        </div>
      </div>

      {/* Priority 3: Asymmetric Analytics + Schedule Queue */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <DriverEarningsChart
            data={earningsSeries}
            currency={settings.currency}
          />
        </div>
        <div className="xl:col-span-5">
          <DriverOverviewTrips
            upcomingAndActive={upcomingAndActiveData}
            pendingRequests={pendingRequests}
          />
        </div>
      </div>

      {/* Priority 4: Visual Fleet Garage */}
      <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-ink">
              Your fleet ({profile.vehicles.length})
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Toggle availability instantly or update vehicle details and rates
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/driver/vehicle">
              <Plus className="h-4 w-4" strokeWidth={1.75} />
              <span>Manage vehicles</span>
            </Link>
          </Button>
        </div>

        {profile.vehicles.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border bg-surface p-6 text-center text-xs text-ink-secondary">
            No vehicles added yet. Add your first vehicle to start accepting bookings.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {profile.vehicles.map((v) => (
              <div
                key={v.id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-raised">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={v.photos[0] ?? "/images/car-placeholder.svg"}
                    alt={`${v.year} ${v.make} ${v.model}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-md bg-charcoal/85 px-2 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-xs">
                    {v.licensePlate}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-ink">
                        {v.year} {v.make} {v.model}
                      </p>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium ${
                          v.isListed ? "text-emerald-700" : "text-ink-muted"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            v.isListed ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        {v.isListed ? "Listed" : "Paused"}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {getVehicleServiceTypes(v).map((st) => (
                        <span
                          key={st}
                          className="rounded-md border border-border bg-white px-2 py-0.5 text-[11px] font-medium text-ink-secondary"
                        >
                          {formatServiceTypeLabel(st)}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                    <Link
                      href="/driver/pricing"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Custom rates
                    </Link>
                    <ListingToggle vehicleId={v.id} initialListed={v.isListed} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
