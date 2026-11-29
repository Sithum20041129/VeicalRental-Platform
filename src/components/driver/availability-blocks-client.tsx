"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  addVehicleBlockAction,
  removeVehicleBlockAction,
} from "@/server/actions/driver";

export function AvailabilityBlocksClient({
  vehicleId,
  blocks,
}: {
  vehicleId: string;
  blocks: Array<{
    id: string;
    startFormatted: string;
    endFormatted: string;
    reason: string | null;
  }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [startTime, setStartTime] = React.useState("");
  const [endTime, setEndTime] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await addVehicleBlockAction(vehicleId, {
      startTime,
      endTime,
      reason,
    });
    setSaving(false);
    if (res.ok) {
      setStartTime("");
      setEndTime("");
      setReason("");
      toast("Block-out dates added", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleRemove(id: string) {
    const res = await removeVehicleBlockAction(id);
    if (res.ok) {
      toast("Block-out removed", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle>Add Block-Out Dates (Maintenance / Leave)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold">From</label>
                <Input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">To</label>
                <Input
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Reason (optional)
              </label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Scheduled service or personal leave"
              />
            </div>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? "Adding..." : "Block these dates"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active Block-Outs</CardTitle>
        </CardHeader>
        <CardContent>
          {blocks.length === 0 ? (
            <p className="text-sm text-slate-500">No block-out dates set.</p>
          ) : (
            <div className="divide-y divide-border">
              {blocks.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {b.startFormatted} → {b.endFormatted}
                    </p>
                    {b.reason && (
                      <p className="text-xs text-slate-500">{b.reason}</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemove(b.id)}
                    aria-label="Remove block-out"
                  >
                    <Trash2 className="h-4 w-4 text-danger" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
