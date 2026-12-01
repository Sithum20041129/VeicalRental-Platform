"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, DollarSign, Mail, Phone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import {
  DriverTripModal,
  type DriverTripModalData,
} from "@/components/driver/driver-trip-modal";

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
        <Card className="border-primary/25 bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <p className="text-xs font-medium text-primary">
                {isNextActive ? "Active trip now" : "Next scheduled trip"}
              </p>
              <CardTitle className="mt-1 text-xl font-medium text-ink">
                {nextTrip.startCityName} → {nextTrip.endCityName}
              </CardTitle>
            </div>
            <BookingStatusBadge status={nextTrip.status} />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-ink-secondary">Customer</p>
                <p className="font-medium text-ink">{nextTrip.customerName}</p>
              </div>
              <div>
                <p className="text-xs text-ink-secondary">Pickup</p>
                <p className="font-medium text-ink">{nextTrip.startFormatted}</p>
              </div>
              <div>
                <p className="text-xs text-ink-secondary">Your payout</p>
                <p className="font-mono font-medium tabular-nums text-primary">
                  {nextTrip.payoutFormatted ?? nextTrip.totalFormatted}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {nextTrip.customerPhone && (
                <Button asChild variant="outline" size="sm">
                  <a href={`tel:${nextTrip.customerPhone}`}>
                    <Phone className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                    Call {nextTrip.customerPhone}
                  </a>
                </Button>
              )}
              <Button asChild variant="outline" size="sm">
                <a href={`mailto:${nextTrip.customerEmail}`}>
                  <Mail className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  Email customer
                </a>
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => setSelectedTripId(nextTrip.id)}
              >
                <span>Manage trip</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {pendingRequests > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-warning-border bg-warning-bg p-4">
          <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
            <DollarSign className="h-4 w-4 text-warning" strokeWidth={1.5} />
            <span>
              You have{" "}
              <span className="font-mono tabular-nums">{pendingRequests}</span>{" "}
              pending pricing request(s) awaiting admin review.
            </span>
          </div>
          <Link
            href="/driver/pricing"
            className="text-xs font-medium text-primary hover:underline"
          >
            View status
          </Link>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Upcoming &amp; active trips</CardTitle>
          <Link
            href="/driver/trips"
            className="text-sm font-medium text-primary hover:underline"
          >
            View all trips
          </Link>
        </CardHeader>
        <CardContent>
          {upcomingAndActive.length === 0 ? (
            <div className="flex items-center gap-3 py-4 text-sm text-ink-secondary">
              <Calendar className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
              <span>No upcoming trips scheduled yet.</span>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {upcomingAndActive.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedTripId(b.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg px-2 py-3 text-left transition-colors duration-150 ease-smooth hover:bg-raised/60"
                >
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {b.startCityName} → {b.endCityName} · {b.customerName}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {b.startFormatted}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <BookingStatusBadge status={b.status} />
                    <span className="font-mono text-sm font-medium tabular-nums text-ink">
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
