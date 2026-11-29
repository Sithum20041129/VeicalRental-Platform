import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, CheckCircle2, Phone } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageAuth } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CopyBookingNumber, PrintButton } from "@/components/booking/print-button";

export const dynamic = "force-dynamic";

function formatIcsDate(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export default async function BookingConfirmedPage({
  params,
}: {
  params: Promise<{ bookingNumber: string }>;
}) {
  const user = await requirePageAuth();
  const { bookingNumber } = await params;

  const [booking, settings] = await Promise.all([
    prisma.booking.findUnique({
      where: { bookingNumber },
      include: {
        vehicle: true,
        driver: { include: { user: true } },
        startCity: true,
        endCity: true,
      },
    }),
    getSettings(prisma),
  ]);

  if (!booking || (booking.customerId !== user.id && user.role !== "ADMIN")) {
    notFound();
  }

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `UID:${booking.bookingNumber}@rideflow.lk`,
    `DTSTART:${formatIcsDate(booking.startTime)}`,
    `DTEND:${formatIcsDate(booking.endTime)}`,
    `SUMMARY:RideFlow: ${booking.vehicle.year} ${booking.vehicle.make} ${booking.vehicle.model}`,
    `DESCRIPTION:Booking ${booking.bookingNumber} (${booking.startCity.name} to ${booking.endCity.name})`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const icsHref = `data:text/calendar;charset=utf8,${encodeURIComponent(icsContent)}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-cta" aria-hidden="true" />
        <h1 className="mt-3 font-heading text-3xl font-extrabold text-ink">
          Booking Confirmed!
        </h1>
        <p className="mt-1 text-slate-700">
          Your {booking.vehicle.year} {booking.vehicle.make}{" "}
          {booking.vehicle.model} is reserved for your trip.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <span className="rounded-xl border border-emerald-300 bg-white px-4 py-2 font-mono text-lg font-extrabold text-ink">
            {booking.bookingNumber}
          </span>
          <CopyBookingNumber bookingNumber={booking.bookingNumber} />
        </div>
      </div>

      <Card>
        <CardContent className="pt-6 space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-slate-500">Route</p>
              <p className="font-bold text-ink">
                {booking.startCity.name} → {booking.endCity.name}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Service</p>
              <p className="font-bold text-ink">
                {booking.serviceType === "WITH_DRIVER"
                  ? "With Professional Driver"
                  : "Self-Drive"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Pickup</p>
              <p className="font-semibold text-ink">
                {formatBusinessDateTime(booking.startTime, settings.timezone)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Return</p>
              <p className="font-semibold text-ink">
                {formatBusinessDateTime(booking.endTime, settings.timezone)}
              </p>
            </div>
          </div>

          <div className="border-t border-border pt-4 flex items-center justify-between">
            <span className="font-semibold text-slate-700">
              Total (Pay at pickup)
            </span>
            <span className="font-heading text-xl font-extrabold text-ink">
              {formatCurrency(booking.totalPrice.toString(), booking.currency)}
            </span>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
            <p className="font-semibold text-ink">
              Next step:{" "}
              {booking.serviceType === "WITH_DRIVER"
                ? `Your driver ${booking.driver.displayName ?? booking.driver.user.name} will contact you before pickup.`
                : `Coordinate key handover with ${booking.driver.displayName ?? booking.driver.user.name}.`}
            </p>
            {booking.driver.user.phone && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                <Phone className="h-4 w-4" />
                {booking.driver.user.phone}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <PrintButton />
          <Button asChild variant="outline" size="sm">
            <a href={icsHref} download={`${booking.bookingNumber}.ics`}>
              <CalendarPlus className="h-4 w-4" />
              Add to Calendar
            </a>
          </Button>
        </div>
        <Button asChild variant="primary">
          <Link href={`/account/bookings/${booking.id}`}>View in My Bookings</Link>
        </Button>
      </div>
    </div>
  );
}
