"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toggleVehicleListingAction } from "@/server/actions/driver";
import { useToast } from "@/components/ui/toast";

export function ListingToggle({
  vehicleId,
  initialListed,
}: {
  vehicleId: string;
  initialListed: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [listed, setListed] = React.useState(initialListed);
  const [saving, setSaving] = React.useState(false);

  async function toggle() {
    setSaving(true);
    const next = !listed;
    const res = await toggleVehicleListingAction(vehicleId, next);
    setSaving(false);
    if (res.ok) {
      setListed(next);
      toast(
        next
          ? "Vehicle is now accepting new bookings"
          : "Vehicle hidden from new bookings",
        "success"
      );
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={saving}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
        listed
          ? "border-emerald-300 bg-emerald-50 text-emerald-900"
          : "border-slate-300 bg-slate-100 text-slate-700"
      }`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full ${
          listed ? "bg-cta" : "bg-slate-400"
        }`}
      />
      {listed ? "Accepting new bookings" : "Vehicle hidden (not accepting)"}
    </button>
  );
}
