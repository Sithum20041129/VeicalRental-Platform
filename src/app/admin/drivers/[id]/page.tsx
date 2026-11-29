import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { checkDriverRemoval } from "@/server/services/driver";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { Badge } from "@/components/ui/badge";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DriverRemoveRestoreButton } from "@/components/admin/driver-remove-button";

export const dynamic = "force-dynamic";

export default async function AdminDriverDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requirePageRole(["ADMIN"], "/admin/drivers");
  const { id } = await params;

  const [driver, preCheck, settings] = await Promise.all([
    prisma.driverProfile.findUnique({
      where: { id },
      include: {
        user: true,
        homeCity: true,
        serviceCities: { include: { city: true } },
        vehicles: {
          include: {
            pricing: true,
            blocks: { orderBy: { startTime: "asc" } },
          },
        },
        bookings: {
          include: {
            customer: { select: { name: true } },
            startCity: { select: { name: true } },
            endCity: { select: { name: true } },
          },
          orderBy: { startTime: "desc" },
        },
      },
    }),
    checkDriverRemoval(prisma, id).catch(() => null),
    getSettings(prisma),
  ]);

  if (!driver || !preCheck) notFound();
  const vehicle = driver.vehicles[0];

  return (
    <div className="space-y-6">
      <Link
        href="/admin/drivers"
        className="text-sm font-semibold text-primary hover:underline"
      >
        ← Back to Driver Directory
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-3xl font-extrabold text-ink">
              {driver.displayName ?? driver.user.name}
            </h1>
            {driver.isRemoved && <Badge tone="red">Removed</Badge>}
          </div>
          <p className="text-sm text-slate-600">
            {driver.user.email} · {driver.user.phone ?? "No phone"}
          </p>
        </div>

        <DriverRemoveRestoreButton
          driverProfileId={driver.id}
          driverName={driver.displayName ?? driver.user.name}
          isRemoved={driver.isRemoved}
          blockingBookings={preCheck.blockingBookings.map((b) => ({
            id: b.id,
            bookingNumber: b.bookingNumber,
            status: b.status,
            customerName: b.customerName,
          }))}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Driver Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>Experience:</strong> {driver.yearsExperience ?? 0} years ·
              Age {driver.age ?? "N/A"}
            </p>
            <p>
              <strong>Home City:</strong> {driver.homeCity?.name ?? "Not set"}
            </p>
            <p>
              <strong>Operating Cities:</strong>{" "}
              {driver.serviceCities.map((sc) => sc.city.name).join(", ") ||
                "None"}
            </p>
            {driver.bio && <p className="text-slate-600 pt-1">{driver.bio}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vehicle &amp; Overrides</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {vehicle ? (
              <>
                <p>
                  <strong>Vehicle:</strong> {vehicle.year} {vehicle.make}{" "}
                  {vehicle.model} ({vehicle.vehicleType})
                </p>
                <p>
                  <strong>Plate:</strong> {vehicle.licensePlate} ·{" "}
                  {vehicle.seats} seats · {vehicle.transmission}
                </p>
                <p>
                  <strong>Status:</strong>{" "}
                  {vehicle.isListed ? "Listed" : "Unlisted"}
                </p>
                {vehicle.pricing.length > 0 && (
                  <div className="pt-2">
                    <p className="font-semibold">Active custom overrides:</p>
                    {vehicle.pricing.map((p) => (
                      <p key={p.id} className="text-xs text-slate-600">
                        • {p.serviceType}:{" "}
                        {formatCurrency(p.dailyRate.toString(), settings.currency)}
                        /day
                      </p>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="text-slate-500">No vehicle registered yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Booking History ({driver.bookings.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {driver.bookings.length === 0 ? (
            <p className="text-sm text-slate-500">No bookings yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {driver.bookings.map((b) => (
                <Link
                  key={b.id}
                  href={`/admin/bookings/${b.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-slate-50 px-2 rounded-lg"
                >
                  <div>
                    <p className="text-sm font-bold text-ink">
                      {b.bookingNumber} · {b.customer.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {b.startCity.name} → {b.endCity.name} ·{" "}
                      {formatBusinessDateTime(b.startTime, settings.timezone)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <BookingStatusBadge status={b.status} />
                    <span className="text-sm font-bold">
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
