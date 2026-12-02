"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { upsertCityAction } from "@/server/actions/admin";

export interface AdminCityRow {
  id: string;
  name: string;
  slug: string;
  region: string | null;
  isActive: boolean;
  activeDrivers: number;
  confirmedOrders: number;
  inProgressOrders: number;
  completedOrders: number;
  cancelledOrders: number;
}

export function AdminCitiesClient({ cities }: { cities: AdminCityRow[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [addOpen, setAddOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [region, setRegion] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await upsertCityAction(null, { name, region, isActive: true });
    setSaving(false);
    if (res.ok) {
      setName("");
      setRegion("");
      setAddOpen(false);
      toast("City added", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function toggleActive(city: AdminCityRow) {
    const res = await upsertCityAction(city.id, {
      name: city.name,
      region: city.region ?? "",
      isActive: !city.isActive,
    });
    if (res.ok) {
      toast(`${city.name} updated`, "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle>Cities ({cities.length})</CardTitle>
          <Button
            type="button"
            variant="cta"
            size="sm"
            onClick={() => setAddOpen(true)}
          >
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            <span>Add city</span>
          </Button>
        </CardHeader>
        <CardContent>
          {/* Mobile City Cards */}
          <div className="space-y-3 md:hidden">
            {cities.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-border bg-surface p-3.5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink">{c.name}</p>
                    <p className="text-xs text-ink-secondary">
                      {c.region ?? "—"} ·{" "}
                      <span className="font-mono text-ink-muted">/{c.slug}</span>
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant={c.isActive ? "outline" : "amber"}
                    size="sm"
                    onClick={() => toggleActive(c)}
                  >
                    {c.isActive ? "Active" : "Disabled"}
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-border pt-2.5 text-center">
                  <div className="rounded-lg bg-card p-2">
                    <p className="text-[10px] font-medium text-ink-muted">Drivers</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-ink">
                      {c.activeDrivers}
                    </p>
                  </div>
                  <div className="rounded-lg bg-card p-2">
                    <p className="text-[10px] font-medium text-ink-muted">In progress</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-primary">
                      {c.inProgressOrders}
                    </p>
                  </div>
                  <div className="rounded-lg bg-card p-2">
                    <p className="text-[10px] font-medium text-ink-muted">Completed</p>
                    <p className="font-mono text-sm font-bold tabular-nums text-ink">
                      {c.completedOrders}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-ink-muted">
                  <span>
                    Confirmed:{" "}
                    <strong className="font-mono text-ink">{c.confirmedOrders}</strong>
                  </span>
                  <span>
                    Cancelled:{" "}
                    <strong className="font-mono text-ink">{c.cancelledOrders}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Cities Table */}
          <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-surface/70 text-xs font-medium text-ink-secondary">
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Province</th>
                  <th className="px-4 py-3 text-right">Active drivers</th>
                  <th className="px-4 py-3 text-right">Confirmed</th>
                  <th className="px-4 py-3 text-right">In progress</th>
                  <th className="px-4 py-3 text-right">Completed</th>
                  <th className="px-4 py-3 text-right">Cancelled</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cities.map((c) => (
                  <tr
                    key={c.id}
                    className="transition-colors duration-150 ease-smooth hover:bg-raised/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="font-medium text-ink">{c.name}</div>
                      <div className="font-mono text-xs text-ink-muted">
                        /{c.slug}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-secondary">
                      {c.region ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-ink">
                      {c.activeDrivers}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-ink">
                      {c.confirmedOrders}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-primary">
                      {c.inProgressOrders}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-ink">
                      {c.completedOrders}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-ink-muted">
                      {c.cancelledOrders}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant={c.isActive ? "outline" : "amber"}
                        size="sm"
                        onClick={() => toggleActive(c)}
                      >
                        {c.isActive ? "Active" : "Disabled"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <div className="space-y-4">
            <div className="pr-8">
              <DialogTitle className="text-xl font-medium text-ink">
                Add operating city
              </DialogTitle>
              <DialogDescription className="text-xs text-ink-secondary">
                Add a city and province for driver service coverage and trip
                bookings.
              </DialogDescription>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  City name
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Arugam Bay"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Province
                </label>
                <Input
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="e.g. Eastern"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="cta" disabled={saving}>
                  {saving ? "Adding..." : "Add city"}
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
