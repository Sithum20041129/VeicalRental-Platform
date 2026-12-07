"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Clock,
  DollarSign,
  Mail,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import {
  DriverTripModal,
  type DriverTripModalData,
} from "@/components/driver/driver-trip-modal";
import { formatServiceTypeLabel } from "@/lib/services-catalog";

export function DriverActiveTripHero({
  nextTrip,
  isNextActive,
}: {
  nextTrip: DriverTripModalData | null;
  isNextActive: boolean;
}) {
  const [open, setOpen] = React.useState(false);

  if (!nextTrip) {
    return (
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)] sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-ink-muted">Dispatch queue</p>
          <p className="mt-1 text-base font-semibold text-ink">
            No active or upcoming trips right now
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Keep your vehicles listed and your operating cities up to date to receive bookings.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link href="/driver/vehicle">Review fleet</Link>
        </Button>
      </div>
    );
  }

  const stageIdx = isNextActive ? 1 : 0;
  const stages = ["Confirmed", "On trip", "Completed"];

  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_2px_8px_rgba(17,24,39,0.05)]">
        {/* Dark Charcoal Route Command Strip */}
        <div className="bg-charcoal px-5 py-4 text-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  isNextActive ? "bg-emerald-400" : "bg-brand"
                }`}
              />
              <span className="text-xs font-medium text-slate-300">
                {isNextActive ? "Trip in progress" : "Next scheduled trip"} ·{" "}
                <span className="font-mono text-slate-400">
                  {nextTrip.bookingNumber}
                </span>
              </span>
            </div>
            <BookingStatusBadge status={nextTrip.status} />
          </div>

          {/* Route Line + Payout */}
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2.5 text-lg font-semibold tracking-tight text-white sm:text-xl">
              <span>{nextTrip.startCityName}</span>
              <span className="flex items-center gap-1 text-brand" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                <span className="h-px w-6 bg-brand/60" />
                <ArrowRight className="h-4 w-4" strokeWidth={2} />
              </span>
              <span>{nextTrip.endCityName}</span>
            </div>

            <div className="sm:text-right">
              <p className="text-[11px] text-slate-400">Your net payout</p>
              <p className="font-mono text-lg font-semibold tabular-nums text-brand">
                {nextTrip.payoutFormatted ?? nextTrip.totalFormatted}
              </p>
            </div>
          </div>

          {/* 3-Step Progress Stepper */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {stages.map((label, idx) => {
              const reached = idx <= stageIdx;
              return (
                <div key={label} className="space-y-1.5">
                  <div
                    className={`h-1 rounded-full ${
                      reached ? "bg-brand" : "bg-white/15"
                    }`}
                  />
                  <p
                    className={`text-[11px] font-medium ${
                      reached ? "text-white" : "text-slate-400"
                    }`}
                  >
                    {label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Customer & Quick Actions */}
        <div className="p-5">
          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-ink-muted">Customer</p>
              <p className="mt-0.5 font-semibold text-ink">
                {nextTrip.customerName}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Service</p>
              <p className="mt-0.5 font-semibold text-ink">
                {formatServiceTypeLabel(nextTrip.serviceType)}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">Pickup time</p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-ink">
                <Clock className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.6} />
                <span>{nextTrip.startFormatted}</span>
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="cta"
              size="sm"
              onClick={() => setOpen(true)}
            >
              <span>Manage trip</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Button>
            {nextTrip.customerPhone && (
              <Button asChild variant="outline" size="sm">
                <a href={`tel:${nextTrip.customerPhone}`}>
                  <Phone className="h-4 w-4 text-ink-muted" strokeWidth={1.6} />
                  <span>Call {nextTrip.customerPhone}</span>
                </a>
              </Button>
            )}
            <Button asChild variant="outline" size="sm">
              <a href={`mailto:${nextTrip.customerEmail}`}>
                <Mail className="h-4 w-4 text-ink-muted" strokeWidth={1.6} />
                <span>Email customer</span>
              </a>
            </Button>
          </div>
        </div>
      </div>

      <DriverTripModal
        trip={open ? nextTrip : null}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

export function DriverOverviewTrips({
  upcomingAndActive,
  pendingRequests,
}: {
  upcomingAndActive: DriverTripModalData[];
  pendingRequests: number;
}) {
  const [selectedTripId, setSelectedTripId] = React.useState<string | null>(null);

  const selectedTrip = React.useMemo(() => {
    if (!selectedTripId) return null;
    return upcomingAndActive.find((t) => t.id === selectedTripId) ?? null;
  }, [selectedTripId, upcomingAndActive]);

  return (
    <>
      <div className="flex h-full flex-col justify-between rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-ink">
                Upcoming schedule
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Tap a booking to start, complete, or contact the rider
              </p>
            </div>
            <Link
              href="/driver/trips"
              className="text-xs font-medium text-primary hover:underline"
            >
              All trips
            </Link>
          </div>

          {upcomingAndActive.length === 0 ? (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-xs text-ink-secondary">
              <Calendar className="h-4 w-4 text-ink-muted" strokeWidth={1.6} />
              <span>No upcoming trips scheduled yet.</span>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {upcomingAndActive.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedTripId(b.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition-colors hover:bg-raised/60"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-ink">
                        {b.startCityName} → {b.endCityName}
                      </span>
                      <BookingStatusBadge status={b.status} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-muted">
                      {b.startFormatted} · {b.customerName}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-ink">
                    {b.payoutFormatted ?? b.totalFormatted}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {pendingRequests > 0 && (
          <Link
            href="/driver/pricing"
            className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-warning-border bg-warning-bg px-3.5 py-2.5 text-xs font-medium text-ink transition-colors hover:border-brand"
          >
            <span className="flex items-center gap-2">
              <DollarSign className="h-3.5 w-3.5 text-warning" strokeWidth={1.75} />
              <span>
                <strong className="font-mono tabular-nums">
                  {pendingRequests}
                </strong>{" "}
                custom rate request{pendingRequests === 1 ? "" : "s"} pending review
              </span>
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} />
          </Link>
        )}
      </div>

      <DriverTripModal
        trip={selectedTrip}
        onClose={() => setSelectedTripId(null)}
      />
    </>
  );
}
