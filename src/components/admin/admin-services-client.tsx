"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  deleteSiteServiceAction,
  upsertSiteServiceAction,
} from "@/server/actions/admin";
import type { SiteService } from "@/server/services/site-services";

export function AdminServicesClient({
  services,
}: {
  services: SiteService[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [href, setHref] = React.useState("/vehicles");
  const [saving, setSaving] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await upsertSiteServiceAction(null, {
      title,
      description,
      href,
      isActive: true,
    });
    setSaving(false);
    if (res.ok) {
      setTitle("");
      setDescription("");
      setHref("/vehicles");
      toast("Service added", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function toggleActive(service: SiteService) {
    const res = await upsertSiteServiceAction(service.id, {
      title: service.title,
      description: service.description,
      href: service.href,
      isActive: !service.isActive,
    });
    if (res.ok) {
      toast(`${service.title} updated`, "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleDelete(service: SiteService) {
    const res = await deleteSiteServiceAction(service.id);
    if (res.ok) {
      toast(`${service.title} removed`, "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add a new service</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title (e.g. Airport transfers)"
                required
              />
            </div>
            <div className="sm:col-span-4">
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <Input
                value={href}
                onChange={(e) => setHref(e.target.value)}
                placeholder="Link path (e.g. /vehicles?vehicleType=VAN)"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="cta" className="w-full" disabled={saving}>
                {saving ? "Adding..." : "Add service"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configured services ({services.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {services.map((service) => (
              <div
                key={service.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-ink">
                    {service.title}
                  </div>
                  <div className="text-xs text-ink-secondary">
                    {service.description}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-ink-muted">
                    {service.href}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={service.isActive ? "outline" : "ghost"}
                    onClick={() => toggleActive(service)}
                  >
                    {service.isActive ? "Active" : "Hidden"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete ${service.title}`}
                    onClick={() => handleDelete(service)}
                  >
                    <Trash2 className="h-4 w-4 text-ink-muted" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
