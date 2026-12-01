import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { formatServiceTypeLabel } from "@/lib/services-catalog";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AdminBookingActions } from "@/components/admin/admin-booking-actions";

export const dynamic = "force-dynamic";

export default async function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePageRole(["ADMIN"], "/admin/bookings");
  const { id } = await params;

  const [booking, settings] = await Promise.all([
    prisma.booking.findUnique({
      where: { id },
      include: {
        customer: true,
        driver: { include: { user: true } },
        vehicle: true,
        startCity: true,
        endCity: true,
      },
    }),
    getSettings(prisma),
  ]);

  if (!booking) notFound();

  return (
    <div className="space-y-6">
      <Link
        href="/admin/bookings"
        className="text-sm font-semibold text-primary hover:underline"
      >
        ← Back to All Bookings
      </Link>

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
            <CardTitle>Parties</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>Customer:</strong> {booking.customer.name} (
              {booking.customer.email}, {booking.customer.phone ?? "No phone"})
            </p>
            {booking.customer.licenseNumber && (
              <p>
                <strong>Customer Licence:</strong>{" "}
                {booking.customer.licenseNumber}{" "}
                {booking.customer.licensePhotoUrl && (
                  <a
                    href={booking.customer.licensePhotoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline ml-1"
                  >
                    View photo
                  </a>
                )}
              </p>
            )}
            <p>
              <strong>Driver:</strong>{" "}
              <Link
                href={`/admin/drivers/${booking.driverProfileId}`}
                className="text-primary underline"
              >
                {booking.driver.displayName ?? booking.driver.user.name}
              </Link>{" "}
              ({booking.driver.user.phone ?? booking.driver.user.email})
            </p>
            <p>
              <strong>Plate:</strong> {booking.vehicle.licensePlate}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trip &amp; Financials</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>Route:</strong> {booking.startCity.name} →{" "}
              {booking.endCity.name} ({formatServiceTypeLabel(booking.serviceType)})
            </p>
            <p>
              <strong>Window:</strong>{" "}
              {formatBusinessDateTime(booking.startTime, settings.timezone)} →{" "}
              {formatBusinessDateTime(booking.endTime, settings.timezone)}
            </p>
            <p>
              <strong>Rate Source:</strong> {booking.rateSource} (
              {booking.billableDays}d, {booking.billableHours}h)
            </p>
            <p className="text-base font-extrabold text-ink">
              Total:{" "}
              {formatCurrency(booking.totalPrice.toString(), booking.currency)} (
              {booking.paymentStatus})
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Admin Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <AdminBookingActions
            bookingId={booking.id}
            bookingNumber={booking.bookingNumber}
            status={booking.status}
          />
          {booking.cancelReason && (
            <p className="mt-3 text-sm text-danger">
              Cancellation reason: {booking.cancelReason}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
