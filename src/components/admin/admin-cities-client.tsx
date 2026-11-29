"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { upsertCityAction } from "@/server/actions/admin";

export function AdminCitiesClient({
  cities,
}: {
  cities: Array<{
    id: string;
    name: string;
    slug: string;
    region: string | null;
    isActive: boolean;
  }>;
}) {
  const router = useRouter();
  const { toast } = useToast();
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
      toast("City added", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function toggleActive(city: (typeof cities)[number]) {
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
        <CardHeader>
          <CardTitle>Add Operating City</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="flex flex-wrap gap-3">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="City name (e.g. Arugam Bay)"
              className="flex-1 min-w-[200px]"
              required
            />
            <Input
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="Province / Region"
              className="flex-1 min-w-[180px]"
            />
            <Button type="submit" variant="cta" disabled={saving}>
              {saving ? "Adding..." : "Add city"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cities ({cities.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {cities.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between py-3 text-sm"
            >
              <div>
                <p className="font-bold text-ink">{c.name}</p>
                <p className="text-xs text-slate-500">
                  /{c.slug} · {c.region ?? "Sri Lanka"}
                </p>
              </div>
              <Button
                type="button"
                variant={c.isActive ? "outline" : "amber"}
                size="sm"
                onClick={() => toggleActive(c)}
              >
                {c.isActive ? "Active (click to disable)" : "Disabled"}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
