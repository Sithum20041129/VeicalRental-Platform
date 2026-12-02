"use client";

import * as React from "react";
import { ArrowRight, MapPin, Phone } from "lucide-react";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  DriverTripModal,
  type DriverTripModalData,
} from "@/components/driver/driver-trip-modal";
import { formatServiceTypeLabel } from "@/lib/services-catalog";

export type DriverTripRow = DriverTripModalData;

type TripTab =
  | "all"
  | "active"
  | "completed"
  | "with-driver"
  | "self-drive"
  | "airport"
  | "wedding";

export function DriverTripsClient({ trips }: { trips: DriverTripRow[] }) {
  const [tab, setTab] = React.useState<TripTab>("all");
  const [selectedTripId, setSelectedTripId] = React.useState<string | null>(null);

  const selectedTrip = React.useMemo(
    () => trips.find((t) => t.id === selectedTripId) ?? null,
    [trips, selectedTripId]
  );

  const counts = React.useMemo(() => {
    return {
      all: trips.length,
      active: trips.filter(
        (t) => t.status === "CONFIRMED" || t.status === "IN_PROGRESS"
      ).length,
      completed: trips.filter((t) => t.status === "COMPLETED").length,
      "with-driver": trips.filter((t) => t.serviceType === "WITH_DRIVER").length,
      "self-drive": trips.filter((t) => t.serviceType === "WITHOUT_DRIVER")
        .length,
      airport: trips.filter((t) => t.serviceType === "AIRPORT_TRANSFER").length,
      wedding: trips.filter((t) => t.serviceType === "WEDDING_EVENT").length,
    };
  }, [trips]);

  const filtered = React.useMemo(() => {
    switch (tab) {
      case "active":
        return trips.filter(
          (t) => t.status === "CONFIRMED" || t.status === "IN_PROGRESS"
        );
      case "completed":
        return trips.filter((t) => t.status === "COMPLETED");
      case "with-driver":
        return trips.filter((t) => t.serviceType === "WITH_DRIVER");
      case "self-drive":
        return trips.filter((t) => t.serviceType === "WITHOUT_DRIVER");
      case "airport":
        return trips.filter((t) => t.serviceType === "AIRPORT_TRANSFER");
      case "wedding":
        return trips.filter((t) => t.serviceType === "WEDDING_EVENT");
      default:
        return trips;
    }
  }, [tab, trips]);

  const tabs: Array<{ key: TripTab; label: string; count: number }> = [
    { key: "all", label: "All", count: counts.all },
    { key: "active", label: "Active", count: counts.active },
    { key: "completed", label: "Completed", count: counts.completed },
    { key: "with-driver", label: "With driver", count: counts["with-driver"] },
    { key: "self-drive", label: "Self-drive", count: counts["self-drive"] },
    { key: "airport", label: "Airport", count: counts.airport },
    { key: "wedding", label: "Wedding", count: counts.wedding },
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Filter trips"
        className="sticky top-[72px] z-30 flex items-center gap-1 overflow-x-auto rounded-2xl border border-border bg-card/95 p-1.5 shadow-[0_2px_10px_rgba(17,24,39,0.05)] backdrop-blur-sm"
      >
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors sm:flex-1 sm:text-sm ${
                active
                  ? "bg-charcoal text-white"
                  : "text-ink-secondary hover:bg-raised hover:text-ink"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-xs tabular-nums ${
                  active
                    ? "bg-brand text-charcoal"
                    : "bg-surface text-ink-muted"
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No trips in this view"
          description="Trips matching the selected filter will appear here."
        />
      ) : (
        <>
          {/* Mobile Trip Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTripId(t.id)}
                className="w-full rounded-2xl border border-border bg-card p-4 text-left shadow-[0_2px_10px_rgba(17,24,39,0.04)] transition-colors hover:border-brand"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ink-muted">
                    {t.bookingNumber}
                  </span>
                  <BookingStatusBadge status={t.status} />
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-ink">
                  <MapPin className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span className="truncate">
                    {t.startCityName} → {t.endCityName}
                  </span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                  <span className="font-medium text-ink">{t.customerName}</span>
                  <span>·</span>
                  <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                    {formatServiceTypeLabel(t.serviceType)}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink-muted">
                  {t.startFormatted} → {t.endFormatted}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                  <span className="font-mono text-base font-bold tabular-nums text-ink">
                    {t.totalFormatted}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    <span>Manage</span>
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop Trips Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(17,24,39,0.04)] md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface text-xs font-semibold text-ink-secondary">
                    <th className="px-4 py-3">Trip</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Schedule</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((t) => (
                    <tr
                      key={t.id}
                      className="transition-colors hover:bg-raised/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-muted">
                        {t.bookingNumber}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">
                        {t.startCityName} → {t.endCityName}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink">
                          {t.customerName}
                        </div>
                        {t.customerPhone && (
                          <div className="mt-0.5 inline-flex items-center gap-1 font-mono text-xs text-ink-secondary">
                            <Phone
                              className="h-3 w-3 text-ink-muted"
                              strokeWidth={1.5}
                            />
                            <span>{t.customerPhone}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-secondary">
                        <div>{t.startFormatted}</div>
                        <div className="text-ink-muted">to {t.endFormatted}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-primary">
                          {formatServiceTypeLabel(t.serviceType)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <BookingStatusBadge status={t.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="font-mono font-bold tabular-nums text-ink">
                          {t.totalFormatted}
                        </div>
                        <div className="font-mono text-xs text-ink-muted">
                          {t.paymentStatus}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTripId(t.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          <span>Manage</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <DriverTripModal
        trip={selectedTrip}
        onClose={() => setSelectedTripId(null)}
      />
    </div>
  );
}
