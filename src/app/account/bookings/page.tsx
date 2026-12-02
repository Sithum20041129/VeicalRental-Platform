import Link from "next/link";
import Decimal from "decimal.js";
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageAuth } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import { formatServiceTypeLabel } from "@/lib/services-catalog";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { Card, CardContent } from "@/components/ui/card";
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

  const totalSpent = bookings
    .filter((b) => b.status !== "CANCELLED")
    .reduce((acc, b) => acc.plus(b.totalPrice.toString()), new Decimal(0));

  const filtered = bookings.filter((b) => {
    if (activeTab === "upcoming") return b.status === "CONFIRMED";
    if (activeTab === "active") return b.status === "IN_PROGRESS";
    if (activeTab === "past") return b.status === "COMPLETED";
    return b.status === "CANCELLED";
  });

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    { key: "upcoming", label: "Upcoming", count: counts.upcoming },
    { key: "active", label: "Active", count: counts.active },
    { key: "past", label: "Completed", count: counts.past },
    { key: "cancelled", label: "Cancelled", count: counts.cancelled },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">Upcoming</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-primary">
                <CalendarClock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
              {counts.upcoming}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">Active now</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Clock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
              {counts.active}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">Completed</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-raised text-ink-secondary">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink">
              {counts.past}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">Total booked</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-charcoal text-brand">
                <Wallet className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
            </div>
            <p className="mt-2 truncate font-mono text-xl font-bold tabular-nums text-primary sm:text-2xl">
              {formatCurrency(totalSpent.toFixed(2), settings.currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs + Book CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card p-1.5">
          {tabs.map((t) => {
            const active = activeTab === t.key;
            return (
              <Link
                key={t.key}
                href={`/account/bookings?tab=${t.key}`}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "bg-charcoal text-white"
                    : "text-ink-secondary hover:bg-raised hover:text-ink"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-xs tabular-nums ${
                    active
                      ? "bg-brand text-charcoal"
                      : "bg-surface text-ink-muted"
                  }`}
                >
                  {t.count}
                </span>
              </Link>
            );
          })}
        </div>

        <Button asChild variant="cta" size="sm" className="w-full sm:w-auto">
          <Link href="/vehicles">Book another vehicle</Link>
        </Button>
      </div>

      {/* Booking Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" />}
          title={`No ${activeTab} bookings`}
          description="Browse available cars, SUVs, and vans across Sri Lanka to plan your next trip."
          actionLabel="Browse vehicles"
          actionHref="/vehicles"
        />
      ) : (
        <div className="space-y-3.5">
          {filtered.map((b) => (
            <Link
              key={b.id}
              href={`/account/bookings/${b.id}`}
              className="group flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] transition-[border-color,box-shadow] duration-150 hover:border-brand hover:shadow-[0_10px_24px_rgba(17,24,39,0.08)] sm:flex-row sm:items-center"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={b.vehicle.photos[0] ?? "/images/car-placeholder.svg"}
                alt={`${b.vehicle.year} ${b.vehicle.make} ${b.vehicle.model}`}
                className="aspect-[16/10] w-full shrink-0 rounded-xl object-cover sm:h-24 sm:w-36"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-ink-muted">
                    {b.bookingNumber}
                  </span>
                  <BookingStatusBadge status={b.status} />
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-primary">
                    {formatServiceTypeLabel(b.serviceType)}
                  </span>
                </div>
                <h2 className="text-base font-bold text-ink group-hover:text-primary sm:text-lg">
                  {b.vehicle.year} {b.vehicle.make} {b.vehicle.model}
                </h2>
                <p className="flex items-center gap-1.5 text-sm text-ink-secondary">
                  <MapPin className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span className="truncate">
                    {b.startCity.name} → {b.endCity.name}
                  </span>
                </p>
                <p className="text-xs text-ink-muted">
                  Pickup: {formatBusinessDateTime(b.startTime, settings.timezone)}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                <div className="sm:text-right">
                  <p className="font-mono text-lg font-bold tabular-nums text-ink">
                    {formatCurrency(b.totalPrice.toString(), b.currency)}
                  </p>
                  <p className="text-xs text-ink-muted">{b.paymentStatus}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary sm:mt-2">
                  <span>Details</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
