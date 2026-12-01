"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  deleteSiteServiceAction,
  updateServiceVehiclePolicyAction,
  upsertSiteServiceAction,
} from "@/server/actions/admin";
import type {
  BookingServiceMode,
  SiteService,
} from "@/server/services/site-services";
import type { ServiceVehiclePolicy } from "@/server/services/service-policy";

const SERVICE_MODE_LABELS: Record<BookingServiceMode, string> = {
  WITH_DRIVER: "With driver",
  WITHOUT_DRIVER: "Self-drive",
  GENERAL: "General link",
};

export function AdminServicesClient({
  services,
  policy,
}: {
  services: SiteService[];
  policy: ServiceVehiclePolicy;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [href, setHref] = React.useState("/vehicles");
  const [serviceType, setServiceType] =
    React.useState<BookingServiceMode>("GENERAL");
  const [allowMultipleVehicles, setAllowMultipleVehicles] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  async function handleTogglePolicy(key: "WITH_DRIVER" | "WITHOUT_DRIVER") {
    const nextPolicy: ServiceVehiclePolicy = {
      ...policy,
      [key]: !policy[key],
    };
    const res = await updateServiceVehiclePolicyAction(nextPolicy);
    if (res.ok) {
      toast("Vehicle service rule updated", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await upsertSiteServiceAction(null, {
      title,
      description,
      href,
      isActive: true,
      serviceType,
      allowMultipleVehicles,
    });
    setSaving(false);
    if (res.ok) {
      setTitle("");
      setDescription("");
      setHref("/vehicles");
      setServiceType("GENERAL");
      setAllowMultipleVehicles(true);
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
      serviceType: service.serviceType,
      allowMultipleVehicles: service.allowMultipleVehicles,
    });
    if (res.ok) {
      toast(`${service.title} updated`, "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function toggleMultipleVehicles(service: SiteService) {
    const res = await upsertSiteServiceAction(service.id, {
      title: service.title,
      description: service.description,
      href: service.href,
      isActive: service.isActive,
      serviceType: service.serviceType,
      allowMultipleVehicles: !service.allowMultipleVehicles,
    });
    if (res.ok) {
      toast(`${service.title} rule updated`, "success");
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
          <CardTitle>Driver multi-vehicle service rules</CardTitle>
          <p className="mt-1 text-sm text-ink-secondary">
            Choose whether a driver with multiple vehicles can assign each
            booking service to more than one vehicle, or to a single vehicle only.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                {
                  key: "WITH_DRIVER" as const,
                  title: "With driver",
                  detail:
                    "Chauffeur-driven trips where the driver personally operates the vehicle.",
                },
                {
                  key: "WITHOUT_DRIVER" as const,
                  title: "Self-drive",
                  detail:
                    "Rental vehicles handed over to customers without a driver.",
                },
              ] as const
            ).map((item) => {
              const allowed = policy[item.key];
              return (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-ink">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {item.detail}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={allowed ? "cta" : "outline"}
                    onClick={() => handleTogglePolicy(item.key)}
                  >
                    {allowed
                      ? "Multiple vehicles allowed"
                      : "One vehicle per driver"}
                  </Button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add a new service</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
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
                <Select
                  value={serviceType}
                  onChange={(e) => {
                    const mode = e.target.value as BookingServiceMode;
                    setServiceType(mode);
                    if (mode === "WITH_DRIVER") {
                      setAllowMultipleVehicles(policy.WITH_DRIVER);
                    } else if (mode === "WITHOUT_DRIVER") {
                      setAllowMultipleVehicles(policy.WITHOUT_DRIVER);
                    }
                  }}
                >
                  <option value="GENERAL">General link</option>
                  <option value="WITH_DRIVER">With driver</option>
                  <option value="WITHOUT_DRIVER">Self-drive</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-sm text-ink-secondary">
                <input
                  type="checkbox"
                  checked={allowMultipleVehicles}
                  onChange={(e) => setAllowMultipleVehicles(e.target.checked)}
                />
                <span>Allow a driver to enable this across multiple vehicles</span>
              </label>

              <Button type="submit" variant="cta" disabled={saving}>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-ink">
                      {service.title}
                    </span>
                    <span className="rounded-md border border-border bg-surface px-2 py-0.5 text-xs text-ink-secondary">
                      {SERVICE_MODE_LABELS[service.serviceType]}
                    </span>
                  </div>
                  <div className="text-xs text-ink-secondary">
                    {service.description}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-ink-muted">
                    {service.href}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={service.allowMultipleVehicles ? "outline" : "amber"}
                    onClick={() => toggleMultipleVehicles(service)}
                  >
                    {service.allowMultipleVehicles
                      ? "Multiple vehicles"
                      : "Single vehicle only"}
                  </Button>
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
