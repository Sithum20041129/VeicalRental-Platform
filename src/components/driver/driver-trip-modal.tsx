"use client";

import { Mail, Phone } from "lucide-react";
import { BookingStatusBadge } from "@/components/ui/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { DriverTripActions } from "@/components/driver/trip-actions";
import type { BookingStatus, PaymentStatus, ServiceType } from "@prisma/client";

export interface DriverTripModalData {
  id: string;
  bookingNumber: string;
  status: BookingStatus;
  serviceType: ServiceType;
  paymentStatus: PaymentStatus;
  startCityName: string;
  endCityName: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string;
  customerNote: string | null;
  startFormatted: string;
  endFormatted: string;
  totalFormatted: string;
  payoutFormatted?: string;
  canStartNow: boolean;
}

export function DriverTripModal({
  trip,
  onClose,
}: {
  trip: DriverTripModalData | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={trip !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        {trip && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 pr-8">
              <div>
                <DialogDescription className="mt-0 font-mono text-xs text-ink-muted">
                  {trip.bookingNumber}
                </DialogDescription>
                <DialogTitle className="mt-1 text-2xl font-medium text-ink">
                  {trip.startCityName} → {trip.endCityName}
                </DialogTitle>
              </div>
              <BookingStatusBadge status={trip.status} />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-border bg-surface p-4 text-sm">
                <p className="text-xs font-medium text-ink-secondary">
                  Customer contact
                </p>
                <p className="text-base font-medium text-ink">
                  {trip.customerName}
                </p>
                <div className="flex flex-wrap gap-2">
                  {trip.customerPhone && (
                    <a
                      href={`tel:${trip.customerPhone}`}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 font-mono text-xs font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                    >
                      <Phone
                        className="h-3.5 w-3.5 text-ink-muted"
                        strokeWidth={1.5}
                      />
                      {trip.customerPhone}
                    </a>
                  )}
                  <a
                    href={`mailto:${trip.customerEmail}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                  >
                    <Mail
                      className="h-3.5 w-3.5 text-ink-muted"
                      strokeWidth={1.5}
                    />
                    {trip.customerEmail}
                  </a>
                </div>
                {trip.customerNote && (
                  <div className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs font-medium text-ink-muted">
                      Customer note
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {trip.customerNote}
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 rounded-xl border border-border bg-surface p-4 text-sm">
                <p className="text-xs font-medium text-ink-secondary">
                  Schedule &amp; payout
                </p>
                <div className="flex justify-between gap-4 text-xs">
                  <span className="text-ink-secondary">Service type</span>
                  <span className="font-medium text-ink">
                    {trip.serviceType === "WITH_DRIVER"
                      ? "With driver"
                      : "Self-drive"}
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-xs">
                  <span className="text-ink-secondary">Pickup</span>
                  <span className="text-right font-medium text-ink">
                    {trip.startFormatted}
                  </span>
                </div>
                <div className="flex justify-between gap-4 text-xs">
                  <span className="text-ink-secondary">Return</span>
                  <span className="text-right font-medium text-ink">
                    {trip.endFormatted}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-2.5 text-sm font-medium">
                  <span className="text-ink">Trip total</span>
                  <span className="font-mono tabular-nums text-primary">
                    {trip.totalFormatted}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
              <p className="text-xs font-medium text-ink-secondary">
                Trip actions
              </p>
              <DriverTripActions
                bookingId={trip.id}
                status={trip.status}
                canStartNow={trip.canStartNow}
              />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
