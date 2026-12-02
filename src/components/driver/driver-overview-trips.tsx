"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  DollarSign,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import {
  DriverTripModal,
  type DriverTripModalData,
} from "@/components/driver/driver-trip-modal";
import { formatServiceTypeLabel } from "@/lib/services-catalog";

export function DriverOverviewTrips({
  nextTrip,
  upcomingAndActive,
  isNextActive,
  pendingRequests,
}: {
  nextTrip: DriverTripModalData | null;
  upcomingAndActive: DriverTripModalData[];
  isNextActive: boolean;
  pendingRequests: number;
}) {
  const [selectedTripId, setSelectedTripId] = React.useState<string | null>(null);

  const selectedTrip = React.useMemo(() => {
    if (!selectedTripId) return null;
    if (nextTrip?.id === selectedTripId) return nextTrip;
    return upcomingAndActive.find((t) => t.id === selectedTripId) ?? null;
  }, [selectedTripId, nextTrip, upcomingAndActive]);

  return (
    <>
      {nextTrip && (
        <Card className="overflow-hidden border-brand/40">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-charcoal px-5 py-3.5 text-white">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
                {isNextActive ? "Active Trip In Progress" : "Next Scheduled Trip"}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-base font-bold sm:text-lg">
                <MapPin className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate">
                  {nextTrip.startCityName} → {nextTrip.endCityName}
                </span>
              </p>
            </div>
            <BookingStatusBadge status={nextTrip.status} />
          </div>

          <CardContent className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-xs text-ink-muted">Customer</p>
                <p className="font-semibold text-ink">{nextTrip.customerName}</p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Service</p>
                <p className="font-semibold text-ink">
                  {formatServiceTypeLabel(nextTrip.serviceType)}
                </p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Pickup</p>
                <p className="font-semibold text-ink">{nextTrip.startFormatted}</p>
              </div>
              <div>
                <p className="text-xs text-ink-muted">Your payout</p>
                <p className="font-mono text-base font-bold tabular-nums text-primary">
                  {nextTrip.payoutFormatted ?? nextTrip.totalFormatted}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
              {nextTrip.customerPhone && (
                <Button asChild variant="outline" size="sm">
                  <a href={`tel:${nextTrip.customerPhone}`}>
                    <Phone className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
                    Call {nextTrip.customerPhone}
                  </a>
                </Button>
              )}
              <Button asChild variant="outline" size="sm">
                <a href={`mailto:${nextTrip.customerEmail}`}>
                  <Mail className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
                  Email customer
                </a>
              </Button>
              <Button
                type="button"
                variant="cta"
                size="sm"
                onClick={() => setSelectedTripId(nextTrip.id)}
              >
                <span>Manage trip</span>
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {pendingRequests > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-border bg-warning-bg p-4">
          <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
            <DollarSign className="h-4 w-4 shrink-0 text-warning" strokeWidth={1.75} />
            <span>
              You have{" "}
              <span className="font-mono font-bold tabular-nums">
                {pendingRequests}
              </span>{" "}
              pending pricing request(s) awaiting admin review.
            </span>
          </div>
          <Link
            href="/driver/pricing"
            className="text-xs font-semibold text-primary hover:underline"
          >
            View status →
          </Link>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <CardTitle className="text-base font-bold text-ink">
            Upcoming &amp; active trips
          </CardTitle>
          <Link
            href="/driver/trips"
            className="text-xs font-semibold text-primary hover:underline"
          >
            View all trips →
          </Link>
        </CardHeader>
        <CardContent>
          {upcomingAndActive.length === 0 ? (
            <div className="flex items-center gap-3 py-4 text-sm text-ink-secondary">
              <Calendar className="h-4 w-4 text-ink-muted" strokeWidth={1.75} />
              <span>No upcoming trips scheduled yet.</span>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {upcomingAndActive.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedTripId(b.id)}
                  className="flex w-full flex-col gap-2 rounded-xl px-2 py-3.5 text-left transition-colors hover:bg-raised/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-ink-muted">
                        {b.bookingNumber}
                      </span>
                      <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                        {formatServiceTypeLabel(b.serviceType)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-ink">
                      {b.startCityName} → {b.endCityName} · {b.customerName}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {b.startFormatted}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <BookingStatusBadge status={b.status} />
                    <span className="font-mono text-sm font-bold tabular-nums text-ink">
                      {b.totalFormatted}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <DriverTripModal
        trip={selectedTrip}
        onClose={() => setSelectedTripId(null)}
      />
    </>
  );
}
