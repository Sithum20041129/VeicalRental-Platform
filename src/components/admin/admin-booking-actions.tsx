"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { adminCancelBookingAction } from "@/server/actions/admin";
import { startTripAction, completeTripAction } from "@/server/actions/driver";
import type { BookingStatus } from "@prisma/client";

export function AdminBookingActions({
  bookingId,
  bookingNumber,
  status,
}: {
  bookingId: string;
  bookingNumber: string;
  status: BookingStatus;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function handleCancel() {
    if (reason.trim().length < 3) {
      toast("Please enter a mandatory cancellation reason.", "error");
      return;
    }
    setLoading(true);
    const res = await adminCancelBookingAction({ bookingId, reason });
    setLoading(false);
    if (res.ok) {
      setCancelOpen(false);
      toast("Booking cancelled and parties notified", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleStart() {
    setLoading(true);
    const res = await startTripAction(bookingId);
    setLoading(false);
    if (res.ok) {
      toast("Trip marked In Progress", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleComplete() {
    setLoading(true);
    const res = await completeTripAction(bookingId);
    setLoading(false);
    if (res.ok) {
      toast("Trip marked Completed", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <div className="flex flex-wrap gap-3">
      {status === "CONFIRMED" && (
        <Button type="button" variant="primary" disabled={loading} onClick={handleStart}>
          Force Start Trip
        </Button>
      )}
      {status === "IN_PROGRESS" && (
        <Button type="button" variant="cta" disabled={loading} onClick={handleComplete}>
          Mark Trip Completed
        </Button>
      )}
      {(status === "CONFIRMED" || status === "IN_PROGRESS") && (
        <Button
          type="button"
          variant="danger"
          disabled={loading}
          onClick={() => setCancelOpen(true)}
        >
          Cancel Booking (Admin)
        </Button>
      )}

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={`Cancel booking ${bookingNumber}?`}
        description="Both the customer and the driver will be emailed immediately. A reason is mandatory and audit-logged."
        confirmLabel="Cancel booking"
        confirmVariant="danger"
        loading={loading}
        onConfirm={handleCancel}
      >
        <label className="mb-1 block text-xs font-semibold text-slate-700">
          Cancellation reason (required, e.g., Customer request / No-show / Vehicle issue)
        </label>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Enter reason..."
          className="min-h-[80px] text-sm"
        />
      </ConfirmDialog>
    </div>
  );
}
