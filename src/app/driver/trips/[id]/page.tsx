import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone, Mail } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { formatServiceTypeLabel } from "@/lib/services-catalog";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DriverTripActions } from "@/components/driver/trip-actions";

export const dynamic = "force-dynamic";

export default async function DriverTripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/trips");
  const { id } = await params;

  const [booking, settings] = await Promise.all([
    prisma.booking.findUnique({
      where: { id },
      include: {
        customer: { select: { name: true, phone: true, email: true } },
        driver: { select: { userId: true } },
        vehicle: true,
        startCity: true,
        endCity: true,
      },
    }),
    getSettings(prisma),
  ]);

  if (!booking) notFound();
  if (user.role !== "ADMIN" && booking.driver.userId !== user.id) notFound();

  const canStartNow =
    booking.status === "CONFIRMED" &&
    (user.role === "ADMIN" ||
      Date.now() >= booking.startTime.getTime() - 3_600_000);

  return (
    <div className="space-y-6 max-w-4xl">
      <Link
        href="/driver/trips"
        className="text-sm font-semibold text-primary hover:underline"
      >
        ← Back to My Trips
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-sm font-bold text-slate-500">
            {booking.bookingNumber}
          </p>
          <h1 className="font-heading text-3xl font-extrabold text-ink">
            {booking.startCity.name} → {booking.endCity.name}
          </h1>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Customer Contact</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="text-base font-bold text-ink">{booking.customer.name}</p>
            <div className="flex flex-wrap gap-2">
              {booking.customer.phone && (
                <a
                  href={`tel:${booking.customer.phone}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 font-semibold text-ink hover:bg-slate-100"
                >
                  <Phone className="h-4 w-4 text-primary" />
                  {booking.customer.phone}
                </a>
              )}
              <a
                href={`mailto:${booking.customer.email}`}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 font-semibold text-ink hover:bg-slate-100"
              >
                <Mail className="h-4 w-4 text-primary" />
                {booking.customer.email}
              </a>
            </div>
            {booking.customerNote && (
              <div className="rounded-xl border border-border bg-surface p-3">
                <p className="text-xs font-semibold text-slate-500">
                  Customer note
                </p>
                <p className="mt-0.5 text-slate-700">{booking.customerNote}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Schedule &amp; Payout</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Service type</span>
              <span className="font-semibold">
                {formatServiceTypeLabel(booking.serviceType)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Pickup</span>
              <span className="text-right font-semibold">
                {formatBusinessDateTime(booking.startTime, settings.timezone)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Return</span>
              <span className="text-right font-semibold">
                {formatBusinessDateTime(booking.endTime, settings.timezone)}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold text-cta">
              <span>Trip Total</span>
              <span>
                {formatCurrency(booking.totalPrice.toString(), booking.currency)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Trip Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <DriverTripActions
            bookingId={booking.id}
            status={booking.status}
            canStartNow={canStartNow}
          />
        </CardContent>
      </Card>
    </div>
  );
}
