"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import type { AppSettings } from "@/server/services/settings";
import { updateSettingsAction } from "@/server/actions/admin";

export function AdminSettingsClient({ initial }: { initial: AppSettings }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = React.useState(initial);
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateSettingsAction(form);
    setSaving(false);
    if (res.ok) {
      toast("Platform settings updated", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Business &amp; Booking Rules</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Turnaround buffer (hours)
              </label>
              <Input
                type="number"
                min={0}
                max={48}
                value={form.bufferHours}
                onChange={(e) =>
                  setForm({ ...form, bufferHours: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Minimum lead time (hours)
              </label>
              <Input
                type="number"
                min={0}
                max={72}
                value={form.minLeadTimeHours}
                onChange={(e) =>
                  setForm({ ...form, minLeadTimeHours: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Max trip duration (days)
              </label>
              <Input
                type="number"
                min={1}
                max={180}
                value={form.maxTripDays}
                onChange={(e) =>
                  setForm({ ...form, maxTripDays: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Customer cancellation window (hours before start)
              </label>
              <Input
                type="number"
                min={0}
                max={168}
                value={form.cancellationWindowHours}
                onChange={(e) =>
                  setForm({
                    ...form,
                    cancellationWindowHours: Number(e.target.value),
                  })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Platform commission rate (0 to 0.5, e.g. 0.1 = 10%)
              </label>
              <Input
                type="number"
                step="0.01"
                min={0}
                max={0.5}
                value={form.commissionRate}
                onChange={(e) =>
                  setForm({ ...form, commissionRate: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Pricing guardrail warning (%)
              </label>
              <Input
                type="number"
                min={5}
                max={300}
                value={form.guardrailPercent}
                onChange={(e) =>
                  setForm({ ...form, guardrailPercent: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Currency code
              </label>
              <Input
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Business timezone
              </label>
              <Input
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Admin notification email
              </label>
              <Input
                type="email"
                value={form.contactEmail}
                onChange={(e) =>
                  setForm({ ...form, contactEmail: e.target.value })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">
                Operations phone
              </label>
              <Input
                value={form.contactPhone}
                onChange={(e) =>
                  setForm({ ...form, contactPhone: e.target.value })
                }
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={form.requireLicenseForSelfDrive}
              onChange={(e) =>
                setForm({
                  ...form,
                  requireLicenseForSelfDrive: e.target.checked,
                })
              }
              className="h-5 w-5 accent-primary"
            />
            Require driving licence number and photo for self-drive bookings
          </label>

          <Button type="submit" variant="cta" disabled={saving}>
            {saving ? "Saving..." : "Save settings"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
