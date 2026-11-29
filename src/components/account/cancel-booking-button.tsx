"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { cancelMyBookingAction } from "@/server/actions/trip";

export function CancelBookingButton({
  bookingId,
  bookingNumber,
  cancellationWindowHours,
}: {
  bookingId: string;
  bookingNumber: string;
  cancellationWindowHours: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  async function handleConfirm() {
    setLoading(true);
    const res = await cancelMyBookingAction({ bookingId, reason });
    setLoading(false);
    if (res.ok) {
      setOpen(false);
      toast("Booking cancelled", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <>
      <Button type="button" variant="danger" onClick={() => setOpen(true)}>
        Cancel booking
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Cancel booking ${bookingNumber}?`}
        description={`Free cancellation is allowed up to ${cancellationWindowHours} hours before pickup. Once cancelled, the vehicle is released to other travellers.`}
        confirmLabel="Yes, cancel booking"
        confirmVariant="danger"
        loading={loading}
        onConfirm={handleConfirm}
      >
        <label className="mb-1 block text-xs font-semibold text-slate-700">
          Reason for cancelling (optional)
        </label>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Change of travel plans..."
          className="min-h-[80px] text-sm"
        />
      </ConfirmDialog>
    </>
  );
}
