import Link from "next/link";
import { redirect } from "next/navigation";
import { startOfMonth } from "date-fns";
import Decimal from "decimal.js";
import { Phone, Mail, Calendar, DollarSign, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { ListingToggle } from "@/components/driver/listing-toggle";

export const dynamic = "force-dynamic";

export default async function DriverDashboardPage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
    include: {
      vehicles: true,
    },
  });

  if (!profile || (!profile.isProfileComplete && user.role === "DRIVER")) {
    redirect(`/driver/onboarding/${profile?.onboardingStep ?? 1}`);
  }

  if (!profile) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-slate-600">
          No driver profile attached to this admin account.
        </CardContent>
      </Card>
    );
  }

  const vehicle = profile.vehicles[0] ?? null;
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
    vehicle
      ? prisma.pricingRequest.count({
          where: { vehicleId: vehicle.id, status: "PENDING" },
        })
      : Promise.resolve(0),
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-ink">
            Driver Dashboard
          </h1>
          {vehicle && (
            <p className="text-sm text-slate-600">
              {vehicle.year} {vehicle.make} {vehicle.model} ·{" "}
              {vehicle.licensePlate}
            </p>
          )}
        </div>
        {vehicle && (
          <ListingToggle
            vehicleId={vehicle.id}
            initialListed={vehicle.isListed}
          />
        )}
      </div>

      {/* Next Trip Highlight (DRV-11 & §8.4) */}
      {nextTrip && (
        <Card className="border-primary/30 bg-blue-50/40">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                {activeTrip ? "Active Trip Now" : "Next Scheduled Trip"}
              </p>
              <CardTitle className="mt-1 text-xl">
                {nextTrip.startCity.name} → {nextTrip.endCity.name}
              </CardTitle>
            </div>
            <BookingStatusBadge status={nextTrip.status} />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Customer</p>
                <p className="font-bold text-ink">{nextTrip.customer.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pickup</p>
                <p className="font-semibold text-ink">
                  {formatBusinessDateTime(nextTrip.startTime, settings.timezone)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Your Payout</p>
                <p className="font-extrabold text-cta">
                  {formatCurrency(
                    new Decimal(nextTrip.totalPrice.toString())
                      .minus(nextTrip.commissionAmount.toString())
                      .toFixed(2),
                    nextTrip.currency
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {nextTrip.customer.phone && (
                <Button asChild variant="outline" size="sm">
                  <a href={`tel:${nextTrip.customer.phone}`}>
                    <Phone className="h-4 w-4 text-primary" />
                    Call {nextTrip.customer.phone}
                  </a>
                </Button>
              )}
              <Button asChild variant="outline" size="sm">
                <a href={`mailto:${nextTrip.customer.email}`}>
                  <Mail className="h-4 w-4 text-primary" />
                  Email customer
                </a>
              </Button>
              <Button asChild variant="primary" size="sm">
                <Link href={`/driver/trips/${nextTrip.id}`}>
                  Manage trip <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* KPI Summary (DRV-10) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold text-slate-500">Upcoming trips</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {upcomingTrips.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold text-slate-500">Completed trips</p>
            <p className="mt-1 font-heading text-2xl font-extrabold text-ink">
              {completedTrips.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold text-slate-500">
              Earnings this month
            </p>
            <p className="mt-1 font-heading text-xl font-extrabold text-cta">
              {formatCurrency(monthEarnings.toFixed(2), settings.currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-semibold text-slate-500">
              Total earnings
            </p>
            <p className="mt-1 font-heading text-xl font-extrabold text-ink">
              {formatCurrency(totalEarnings.toFixed(2), settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {pendingRequests > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-warning-bg p-4">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-amber-950">
            <DollarSign className="h-5 w-5 text-warning" />
            <span>
              You have {pendingRequests} pending pricing request(s) awaiting admin
              review.
            </span>
          </div>
          <Link
            href="/driver/pricing"
            className="text-xs font-bold text-primary underline"
          >
            View status
          </Link>
        </div>
      )}

      {/* Upcoming List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Upcoming &amp; Active Trips</CardTitle>
          <Link
            href="/driver/trips"
            className="text-sm font-semibold text-primary hover:underline"
          >
            View all trips
          </Link>
        </CardHeader>
        <CardContent>
          {upcomingTrips.length === 0 && !activeTrip ? (
            <div className="flex items-center gap-3 py-4 text-sm text-slate-600">
              <Calendar className="h-5 w-5 text-slate-400" />
              <span>No upcoming trips scheduled yet.</span>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {[...(activeTrip ? [activeTrip] : []), ...upcomingTrips]
                .slice(0, 5)
                .map((b) => (
                  <Link
                    key={b.id}
                    href={`/driver/trips/${b.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-slate-50 px-2 rounded-lg"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        {b.startCity.name} → {b.endCity.name} · {b.customer.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatBusinessDateTime(b.startTime, settings.timezone)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <BookingStatusBadge status={b.status} />
                      <span className="font-bold text-ink text-sm">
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
