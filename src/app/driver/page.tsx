import Link from "next/link";
import { redirect } from "next/navigation";
import { startOfMonth } from "date-fns";
import Decimal from "decimal.js";
import {
  CalendarClock,
  CheckCircle2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListingToggle } from "@/components/driver/listing-toggle";
import { DriverOverviewTrips } from "@/components/driver/driver-overview-trips";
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

  const settings = await getSettings(prisma);
  const monthStart = startOfMonth(new Date());

  const [bookings, pendingRequests] = await Promise.all([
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

  let totalEarnings = new Decimal(0);
  let monthEarnings = new Decimal(0);
  for (const b of completedTrips) {
    const net = new Decimal(b.totalPrice.toString()).minus(
      b.commissionAmount.toString()
    );
    totalEarnings = totalEarnings.plus(net);
    if ((b.completedAt ?? b.createdAt) >= monthStart) {
      monthEarnings = monthEarnings.plus(net);
    }
  }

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

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                Upcoming trips
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                <CalendarClock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
              {upcomingTrips.length}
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
              {completedTrips.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                This month
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-charcoal text-brand">
                <TrendingUp className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 truncate font-mono text-xl font-bold tabular-nums text-primary sm:text-2xl">
              {formatCurrency(monthEarnings.toFixed(2), settings.currency)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                Total earnings
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-raised text-ink-secondary">
                <Wallet className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 truncate font-mono text-xl font-bold tabular-nums text-ink sm:text-2xl">
              {formatCurrency(totalEarnings.toFixed(2), settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Fleet Quick Controls */}
      {profile.vehicles.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="text-base font-bold text-ink">
              Your Fleet ({profile.vehicles.length})
            </CardTitle>
            <Link
              href="/driver/vehicle"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Manage vehicles →
            </Link>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {profile.vehicles.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={v.photos[0] ?? "/images/car-placeholder.svg"}
                      alt={`${v.year} ${v.make} ${v.model}`}
                      className="h-12 w-16 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {v.year} {v.make} {v.model}
                      </p>
                      <p className="truncate font-mono text-[11px] text-ink-muted">
                        {v.licensePlate}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {getVehicleServiceTypes(v).map((st) => (
                          <span
                            key={st}
                            className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary border border-border"
                          >
                            {formatServiceTypeLabel(st)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <ListingToggle vehicleId={v.id} initialListed={v.isListed} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <DriverOverviewTrips
        nextTrip={nextTripData}
        upcomingAndActive={upcomingAndActiveData}
        isNextActive={Boolean(activeTrip)}
        pendingRequests={pendingRequests}
      />
    </div>
  );
}
