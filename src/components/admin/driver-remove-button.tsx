"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import {
  removeDriverAction,
  restoreDriverAction,
} from "@/server/actions/admin";

export function DriverRemoveRestoreButton({
  driverProfileId,
  driverName,
  isRemoved,
  blockingBookings,
}: {
  driverProfileId: string;
  driverName: string;
  isRemoved: boolean;
  blockingBookings: Array<{
    id: string;
    bookingNumber: string;
    status: string;
    customerName: string;
  }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function handleRemove() {
    setLoading(true);
    const res = await removeDriverAction(driverProfileId);
    setLoading(false);
    if (res.ok) {
      setOpen(false);
      toast("Driver soft-removed and vehicle unlisted", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleRestore() {
    setLoading(true);
    const res = await restoreDriverAction(driverProfileId);
    setLoading(false);
    if (res.ok) {
      toast("Driver restored to active DRIVER role", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  if (isRemoved) {
    return (
      <Button
        type="button"
        variant="cta"
        disabled={loading}
        onClick={handleRestore}
      >
        <RotateCcw className="h-4 w-4" />
        {loading ? "Restoring..." : "Restore driver"}
      </Button>
    );
  }

  return (
    <>
      <Button type="button" variant="danger" onClick={() => setOpen(true)}>
        <Trash2 className="h-4 w-4" />
        Remove driver
      </Button>

      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Remove driver ${driverName}?`}
        description={
          blockingBookings.length > 0
            ? "This driver still has future or active bookings. You must cancel each affected booking before removing the driver."
            : "This will softly deactivate their driver profile, unlist their vehicle, and revert their account to Customer. Historical trips and revenue stay intact for analytics."
        }
        confirmLabel={
          blockingBookings.length > 0 ? "Blocked by active bookings" : "Remove driver"
        }
        confirmVariant="danger"
        loading={loading || blockingBookings.length > 0}
        onConfirm={handleRemove}
      >
        {blockingBookings.length > 0 && (
          <div className="space-y-2 rounded-xl border border-amber-300 bg-warning-bg p-3 text-xs">
            <p className="font-bold text-amber-950">
              Affected bookings ({blockingBookings.length}):
            </p>
            {blockingBookings.map((b) => (
              <div key={b.id} className="flex items-center justify-between">
                <span>
                  {b.bookingNumber} · {b.customerName} ({b.status})
                </span>
                <Link
                  href={`/admin/bookings/${b.id}`}
                  className="font-bold text-primary underline"
                >
                  Resolve →
                </Link>
              </div>
            ))}
          </div>
        )}
      </ConfirmDialog>
    </>
  );
}
