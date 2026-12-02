"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Download, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import { formatServiceTypeLabel } from "@/lib/services-catalog";
import type { BookingStatus, ServiceType } from "@prisma/client";

export interface AdminOverviewBookingRow {
  id: string;
  bookingNumber: string;
  status: BookingStatus;
  serviceType: ServiceType;
  customerName: string;
  vehicleLabel: string;
  startCityId: string;
  endCityId: string;
  startCityName: string;
  endCityName: string;
  startFormatted: string;
  totalFormatted: string;
}

export function AdminOverviewBookingsClient({
  bookings,
  cities,
}: {
  bookings: AdminOverviewBookingRow[];
  cities: Array<{ id: string; name: string }>;
}) {
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState<string>("");
  const [cityId, setCityId] = React.useState<string>("");
  const [limit, setLimit] = React.useState<number>(6);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (status && b.status !== status) return false;
      if (cityId && b.startCityId !== cityId && b.endCityId !== cityId) {
        return false;
      }
      if (q) {
        const matchesNumber = b.bookingNumber.toLowerCase().includes(q);
        const matchesCustomer = b.customerName.toLowerCase().includes(q);
        const matchesVehicle = b.vehicleLabel.toLowerCase().includes(q);
        if (!matchesNumber && !matchesCustomer && !matchesVehicle) return false;
      }
      return true;
    });
  }, [bookings, query, status, cityId]);

  const visible = limit === 0 ? filtered : filtered.slice(0, limit);

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle className="text-base font-bold text-ink sm:text-lg">
            Recent bookings
          </CardTitle>
          <p className="mt-0.5 text-xs text-ink-muted">
            Showing {visible.length} of {filtered.length} matching bookings
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <a href="/api/admin/export">
            <Download className="h-4 w-4" strokeWidth={1.75} />
            <span>Export CSV</span>
          </a>
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Instant filter bar (no Filter button) */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search booking #, customer, vehicle"
            aria-label="Search bookings"
          />
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
          <Select
            value={cityId}
            onChange={(e) => setCityId(e.target.value)}
            aria-label="Filter by city"
          >
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Select
            value={String(limit)}
            onChange={(e) => setLimit(Number(e.target.value))}
            aria-label="Number of bookings to show"
          >
            <option value="6">Show 6</option>
            <option value="10">Show 10</option>
            <option value="20">Show 20</option>
            <option value="50">Show 50</option>
            <option value="0">Show all ({filtered.length})</option>
          </Select>
        </div>

        {visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-muted">
            No bookings match the selected filters
          </p>
        ) : (
          <>
            {/* Mobile Booking Cards */}
            <div className="space-y-3 md:hidden">
              {visible.map((b) => (
                <Link
                  key={b.id}
                  href={`/admin/bookings/${b.id}`}
                  className="block rounded-xl border border-border bg-surface p-3.5 transition-colors hover:border-brand"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-ink-muted">
                      {b.bookingNumber}
                    </span>
                    <BookingStatusBadge status={b.status} />
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-ink">
                    {b.customerName}
                  </p>
                  <p className="text-xs text-ink-secondary">{b.vehicleLabel}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-ink">
                      <MapPin className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} />
                      {b.startCityName} → {b.endCityName}
                    </span>
                    <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                      {formatServiceTypeLabel(b.serviceType)}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5 text-xs">
                    <span className="text-ink-muted">{b.startFormatted}</span>
                    <span className="font-mono text-sm font-bold tabular-nums text-ink">
                      {b.totalFormatted}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Desktop Bookings Table */}
            <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface text-xs font-semibold text-ink-secondary">
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Vehicle</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Pickup</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {visible.map((b) => (
                    <tr
                      key={b.id}
                      className="transition-colors hover:bg-raised/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink-muted">
                        {b.bookingNumber}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">
                        {b.customerName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-secondary">
                        {b.vehicleLabel}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded-md bg-brand-soft px-2 py-0.5 text-xs font-semibold text-primary">
                          {formatServiceTypeLabel(b.serviceType)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-ink">
                        {b.startCityName} → {b.endCityName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-secondary">
                        {b.startFormatted}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <BookingStatusBadge status={b.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold tabular-nums text-ink">
                        {b.totalFormatted}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/admin/bookings/${b.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          <span>View</span>
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
