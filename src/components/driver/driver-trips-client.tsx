"use client";

import * as React from "react";
import { ArrowRight, Phone } from "lucide-react";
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
    { key: "self-drive", label: "Rent a vehicle", count: counts["self-drive"] },
    { key: "airport", label: "Airport transfer", count: counts.airport },
    { key: "wedding", label: "Wedding & event", count: counts.wedding },
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Filter trips"
        className="sticky top-20 z-30 flex items-center justify-between gap-1 overflow-x-auto rounded-2xl border border-border bg-card/95 p-1.5 shadow-[0_1px_2px_rgba(31,27,22,0.05)] backdrop-blur-sm"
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
              className={`inline-flex h-9 flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm transition-colors duration-150 ease-smooth ${
                active
                  ? "bg-primary font-medium text-primary-foreground"
                  : "font-normal text-ink-secondary hover:bg-raised hover:text-ink"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-xs tabular-nums ${
                  active
                    ? "bg-white/20 text-primary-foreground"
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
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(31,27,22,0.05)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface/70 text-xs font-medium text-ink-secondary">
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
                    className="transition-colors duration-150 ease-smooth hover:bg-raised/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-muted">
                      {t.bookingNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">
                      {t.startCityName} → {t.endCityName}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">{t.customerName}</div>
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
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-secondary">
                      {formatServiceTypeLabel(t.serviceType)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <BookingStatusBadge status={t.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="font-mono font-medium tabular-nums text-ink">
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
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <span>Manage</span>
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <DriverTripModal
        trip={selectedTrip}
        onClose={() => setSelectedTripId(null)}
      />
    </div>
  );
}
