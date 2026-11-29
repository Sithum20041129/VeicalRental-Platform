import Link from "next/link";
import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { BookingStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; cityId?: string }>;
}) {
  await requirePageRole(["ADMIN"], "/admin/bookings");
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";

  const [bookings, cities, settings] = await Promise.all([
    prisma.booking.findMany({
      where: {
        ...(sp.status ? { status: sp.status as BookingStatus } : {}),
        ...(sp.cityId
          ? { OR: [{ startCityId: sp.cityId }, { endCityId: sp.cityId }] }
          : {}),
        ...(q
          ? {
              OR: [
                { bookingNumber: { contains: q, mode: "insensitive" } },
                { customer: { name: { contains: q, mode: "insensitive" } } },
              ],
            }
          : {}),
      },
      include: {
        customer: { select: { name: true, email: true } },
        driver: { select: { displayName: true } },
        vehicle: { select: { make: true, model: true, year: true } },
        startCity: { select: { name: true } },
        endCity: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.city.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    getSettings(prisma),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-ink">
            All Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {bookings.length} booking(s) matching filters
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <a href="/api/admin/export?type=bookings">
            <Download className="h-4 w-4" />
            Export CSV
          </a>
        </Button>
      </div>

      <form className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-4">
        <Input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Booking # or customer name..."
        />
        <Select name="status" defaultValue={sp.status ?? ""}>
          <option value="">All statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
        <Select name="cityId" defaultValue={sp.cityId ?? ""}>
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="primary">
          Filter
        </Button>
      </form>

      <div className="space-y-3">
        {bookings.map((b) => (
          <Link
            key={b.id}
            href={`/admin/bookings/${b.id}`}
            className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-white p-4 shadow-xs hover:border-primary sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-500">
                  {b.bookingNumber}
                </span>
                <BookingStatusBadge status={b.status} />
                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium">
                  {b.serviceType === "WITH_DRIVER" ? "With Driver" : "Self-Drive"}
                </span>
              </div>
              <p className="font-semibold text-ink">
                {b.vehicle.year} {b.vehicle.make} {b.vehicle.model} ·{" "}
                {b.startCity.name} → {b.endCity.name}
              </p>
              <p className="text-xs text-slate-500">
                Customer: {b.customer.name} · Driver:{" "}
                {b.driver.displayName ?? "Unassigned"} ·{" "}
                {formatBusinessDateTime(b.startTime, settings.timezone)}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="font-heading text-lg font-extrabold text-ink">
                {formatCurrency(b.totalPrice.toString(), b.currency)}
              </p>
              <p className="text-xs text-slate-500">{b.paymentStatus}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
