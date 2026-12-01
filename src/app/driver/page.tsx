import { redirect } from "next/navigation";
import { startOfMonth } from "date-fns";
import Decimal from "decimal.js";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Card, CardContent } from "@/components/ui/card";
import { ListingToggle } from "@/components/driver/listing-toggle";
import { DriverOverviewTrips } from "@/components/driver/driver-overview-trips";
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
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">Upcoming trips</p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
              {upcomingTrips.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">Completed trips</p>
            <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-ink">
              {completedTrips.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">
              Earnings this month
            </p>
            <p className="mt-2 font-mono text-xl font-medium tabular-nums text-primary">
              {formatCurrency(monthEarnings.toFixed(2), settings.currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-ink-secondary">
              Total earnings
            </p>
            <p className="mt-2 font-mono text-xl font-medium tabular-nums text-ink">
              {formatCurrency(totalEarnings.toFixed(2), settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {profile.vehicles.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {profile.vehicles.map((v) => (
            <div
              key={v.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(31,27,22,0.05)]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">
                  {v.year} {v.make} {v.model}
                </p>
                <p className="mt-0.5 font-mono text-xs text-ink-muted">
                  {v.licensePlate} ·{" "}
                  {v.offeredService === "BOTH"
                    ? "With driver & Self-drive"
                    : v.offeredService === "WITH_DRIVER"
                      ? "With driver"
                      : "Self-drive"}
                </p>
              </div>
              <ListingToggle vehicleId={v.id} initialListed={v.isListed} />
            </div>
          ))}
        </div>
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
