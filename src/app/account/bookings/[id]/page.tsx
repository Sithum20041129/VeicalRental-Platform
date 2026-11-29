import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone, Mail } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageAuth } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { isWithinCustomerCancellationWindow } from "@/server/services/booking";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CancelBookingButton } from "@/components/account/cancel-booking-button";
import { PrintButton } from "@/components/booking/print-button";

export const dynamic = "force-dynamic";

export default async function CustomerBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageAuth();
  const { id } = await params;

  const [booking, settings] = await Promise.all([
    prisma.booking.findUnique({
      where: { id },
      include: {
        vehicle: true,
        driver: { include: { user: true } },
        startCity: true,
        endCity: true,
      },
    }),
    getSettings(prisma),
  ]);

  if (!booking || booking.customerId !== user.id) {
    notFound();
  }

  const canCancel =
    booking.status === "CONFIRMED" &&
    isWithinCustomerCancellationWindow(
      booking.startTime,
      new Date(),
      settings.cancellationWindowHours
    );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/account/bookings"
          className="text-sm font-semibold text-primary hover:underline"
        >
          ← Back to My Bookings
        </Link>
        <PrintButton />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-sm font-bold text-slate-500">
            {booking.bookingNumber}
          </p>
          <h1 className="font-heading text-3xl font-extrabold text-ink">
            {booking.vehicle.year} {booking.vehicle.make} {booking.vehicle.model}
          </h1>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Trip Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Service</span>
              <span className="font-semibold text-ink">
                {booking.serviceType === "WITH_DRIVER"
                  ? "With Professional Driver"
                  : "Self-Drive"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pickup City</span>
              <span className="font-semibold text-ink">
                {booking.startCity.name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Drop-off City</span>
              <span className="font-semibold text-ink">
                {booking.endCity.name}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Pickup</span>
              <span className="text-right font-semibold text-ink">
                {formatBusinessDateTime(booking.startTime, settings.timezone)}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Return</span>
              <span className="text-right font-semibold text-ink">
                {formatBusinessDateTime(booking.endTime, settings.timezone)}
              </span>
            </div>
            {booking.customerNote && (
              <div className="border-t border-border pt-2">
                <p className="text-xs font-semibold text-slate-500">Your note</p>
                <p className="mt-0.5 text-slate-700">{booking.customerNote}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Price Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {booking.billableDays > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {booking.billableDays} day(s) ×{" "}
                  {formatCurrency(
                    booking.appliedDailyRate.toString(),
                    booking.currency
                  )}
                </span>
                <span className="font-semibold">
                  {formatCurrency(
                    booking.billableDays * Number(booking.appliedDailyRate),
                    booking.currency
                  )}
                </span>
              </div>
            )}
            {booking.billableHours > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {booking.billableHours} hour(s) ×{" "}
                  {formatCurrency(
                    booking.appliedHourlyRate.toString(),
                    booking.currency
                  )}
                </span>
                <span className="font-semibold">
                  {formatCurrency(
                    booking.billableHours * Number(booking.appliedHourlyRate),
                    booking.currency
                  )}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2 text-base font-extrabold text-ink">
              <span>Total</span>
              <span>
                {formatCurrency(booking.totalPrice.toString(), booking.currency)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Payment Status</span>
              <span>{booking.paymentStatus} (Pay at pickup)</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {booking.serviceType === "WITH_DRIVER"
              ? "Driver Contact"
              : "Vehicle Owner Contact (Pickup)"}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-bold text-ink">
              {booking.driver.displayName ?? booking.driver.user.name}
            </p>
            <p className="text-xs text-slate-500">
              Vehicle plate: {booking.vehicle.licensePlate}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {booking.driver.user.phone && (
              <a
                href={`tel:${booking.driver.user.phone}`}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-100"
              >
                <Phone className="h-4 w-4 text-primary" />
                {booking.driver.user.phone}
              </a>
            )}
            <a
              href={`mailto:${booking.driver.user.email}`}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-100"
            >
              <Mail className="h-4 w-4 text-primary" />
              {booking.driver.user.email}
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Status Timeline (CUS-02) */}
      <Card>
        <CardHeader>
          <CardTitle>Status Timeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-700">
          <p>
            • Confirmed on{" "}
            {formatBusinessDateTime(booking.createdAt, settings.timezone)}
          </p>
          {booking.startedAt && (
            <p>
              • Trip started on{" "}
              {formatBusinessDateTime(booking.startedAt, settings.timezone)}
            </p>
          )}
          {booking.completedAt && (
            <p>
              • Trip completed on{" "}
              {formatBusinessDateTime(booking.completedAt, settings.timezone)}
            </p>
          )}
          {booking.cancelledAt && (
            <p className="text-danger">
              • Cancelled on{" "}
              {formatBusinessDateTime(booking.cancelledAt, settings.timezone)} (
              {booking.cancelReason})
            </p>
          )}
        </CardContent>
      </Card>

      {booking.status === "CONFIRMED" && (
        <div className="no-print flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-white p-5">
          <div>
            <p className="font-semibold text-ink">Cancellation policy</p>
            <p className="text-xs text-slate-600">
              {canCancel
                ? `You can cancel free of charge up to ${settings.cancellationWindowHours} hours before pickup.`
                : `Online cancellation closes ${settings.cancellationWindowHours} hours before pickup.`}
            </p>
          </div>
          {canCancel && (
            <CancelBookingButton
              bookingId={booking.id}
              bookingNumber={booking.bookingNumber}
              cancellationWindowHours={settings.cancellationWindowHours}
            />
          )}
        </div>
      )}
    </div>
  );
}
