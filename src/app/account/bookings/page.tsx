import Link from "next/link";
import { Calendar, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageAuth } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { formatServiceTypeLabel } from "@/lib/services-catalog";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

type TabKey = "upcoming" | "active" | "past" | "cancelled";

export default async function CustomerBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requirePageAuth("/account/bookings");
  const { tab } = await searchParams;
  const activeTab: TabKey =
    tab === "active" || tab === "past" || tab === "cancelled" ? tab : "upcoming";

  const [bookings, settings] = await Promise.all([
    prisma.booking.findMany({
      where: { customerId: user.id },
      include: {
        vehicle: { select: { make: true, model: true, year: true, photos: true } },
        startCity: { select: { name: true } },
        endCity: { select: { name: true } },
      },
      orderBy: { startTime: "desc" },
    }),
    getSettings(prisma),
  ]);

  const counts = {
    upcoming: bookings.filter((b) => b.status === "CONFIRMED").length,
    active: bookings.filter((b) => b.status === "IN_PROGRESS").length,
    past: bookings.filter((b) => b.status === "COMPLETED").length,
    cancelled: bookings.filter((b) => b.status === "CANCELLED").length,
  };

  const filtered = bookings.filter((b) => {
    if (activeTab === "upcoming") return b.status === "CONFIRMED";
    if (activeTab === "active") return b.status === "IN_PROGRESS";
    if (activeTab === "past") return b.status === "COMPLETED";
    return b.status === "CANCELLED";
  });

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "upcoming", label: `Upcoming (${counts.upcoming})` },
    { key: "active", label: `Active (${counts.active})` },
    { key: "past", label: `Past (${counts.past})` },
    { key: "cancelled", label: `Cancelled (${counts.cancelled})` },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-ink">
            My Bookings
          </h1>
          <p className="mt-1 text-slate-600">
            Track your upcoming rides, view driver details, or cancel within the
            free window.
          </p>
        </div>
        <Button asChild variant="cta">
          <Link href="/vehicles">Book another vehicle</Link>
        </Button>
      </div>

      <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/account/bookings?tab=${t.key}`}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === t.key
                ? "bg-primary text-white"
                : "bg-white text-slate-700 border border-border hover:bg-slate-50"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title={`No ${activeTab} bookings`}
          description="Browse available cars, SUVs, and vans across Sri Lanka to plan your next trip."
          actionLabel="Browse vehicles"
          actionHref="/vehicles"
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((b) => (
            <Link
              key={b.id}
              href={`/account/bookings/${b.id}`}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 shadow-sm transition-all hover:border-primary sm:flex-row sm:items-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.vehicle.photos[0] ?? "/images/car-placeholder.svg"}
                alt={`${b.vehicle.year} ${b.vehicle.make} ${b.vehicle.model}`}
                className="h-24 w-full rounded-xl object-cover sm:w-36"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500">
                    {b.bookingNumber}
                  </span>
                  <BookingStatusBadge status={b.status} />
                  <span className="rounded bg-raised px-2 py-0.5 text-xs font-medium text-ink-secondary">
                    {formatServiceTypeLabel(b.serviceType)}
                  </span>
                </div>
                <h2 className="font-heading text-lg font-bold text-ink">
                  {b.vehicle.year} {b.vehicle.make} {b.vehicle.model}
                </h2>
                <p className="flex items-center gap-1.5 text-sm text-slate-600">
                  <MapPin className="h-4 w-4 text-primary" />
                  {b.startCity.name} → {b.endCity.name}
                </p>
                <p className="text-xs text-slate-500">
                  Pickup: {formatBusinessDateTime(b.startTime, settings.timezone)}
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
      )}
    </div>
  );
}
