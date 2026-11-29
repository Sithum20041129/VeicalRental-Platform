"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Play } from "lucide-react";
import type { BookingStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { startTripAction, completeTripAction } from "@/server/actions/driver";

export function DriverTripActions({
  bookingId,
  status,
  canStartNow,
}: {
  bookingId: string;
  status: BookingStatus;
  canStartNow: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = React.useState(false);

  async function handleStart() {
    setLoading(true);
    const res = await startTripAction(bookingId);
    setLoading(false);
    if (res.ok) {
      toast("Trip started!", "success");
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
      setConfirmCompleteOpen(false);
      toast("Trip marked completed!", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {status === "CONFIRMED" && (
          <Button
            type="button"
            variant="primary"
            disabled={!canStartNow || loading}
            onClick={handleStart}
          >
            <Play className="h-4 w-4" />
            {loading ? "Starting..." : "Start trip"}
          </Button>
        )}

        {status === "IN_PROGRESS" && (
          <Button
            type="button"
            variant="cta"
            disabled={loading}
            onClick={() => setConfirmCompleteOpen(true)}
          >
            <CheckCircle2 className="h-4 w-4" />
            Complete trip
          </Button>
        )}
      </div>

      {status === "CONFIRMED" && !canStartNow && (
        <p className="text-xs text-slate-600">
          &ldquo;Start trip&rdquo; unlocks 1 hour before the scheduled pickup time.
        </p>
      )}

      {/* DRV-14: Drivers cannot reject/cancel confirmed bookings */}
      {(status === "CONFIRMED" || status === "IN_PROGRESS") && (
        <div className="rounded-xl border border-border bg-surface p-3.5 text-xs text-slate-600">
          Confirmed bookings cannot be rejected or cancelled by drivers. Need help
          with a trip? Please contact your RideFlow administrator.
        </div>
      )}

      <ConfirmDialog
        open={confirmCompleteOpen}
        onOpenChange={setConfirmCompleteOpen}
        title="Mark this trip as Completed?"
        description="This action cannot be undone by you once confirmed, and it releases your vehicle for new bookings."
        confirmLabel="Yes, complete trip"
        confirmVariant="cta"
        loading={loading}
        onConfirm={handleComplete}
      />
    </div>
  );
}
