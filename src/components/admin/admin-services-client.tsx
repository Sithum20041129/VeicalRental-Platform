"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import type { ServiceType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { PLATFORM_SERVICES_LIST } from "@/lib/services-catalog";
import { updateServiceVehiclePolicyAction } from "@/server/actions/admin";
import type { ServiceVehiclePolicy } from "@/server/services/service-policy";

export function AdminServicesClient({
  policy,
}: {
  policy: ServiceVehiclePolicy;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [savingKey, setSavingKey] = React.useState<ServiceType | null>(null);

  async function handleTogglePolicy(key: ServiceType) {
    setSavingKey(key);
    const nextPolicy: ServiceVehiclePolicy = {
      ...policy,
      [key]: !policy[key],
    };
    const res = await updateServiceVehiclePolicyAction(nextPolicy);
    setSavingKey(null);
    if (res.ok) {
      toast("Service multi-vehicle rule updated", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Platform services &amp; multi-vehicle rules</CardTitle>
          <p className="mt-1 text-sm text-ink-secondary">
            Services and their pricing formulas are defined at the platform
            level. Control which services a driver can assign to multiple
            vehicles, and manage their rates under Pricing.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/admin/pricing">
            <span>Manage pricing</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {/* Mobile Service Cards */}
        <div className="space-y-3 md:hidden">
          {PLATFORM_SERVICES_LIST.map((service) => {
            const allowed = policy[service.type];
            return (
              <div
                key={service.type}
                className="space-y-3 rounded-xl border border-border bg-surface p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-ink">{service.title}</p>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {service.href}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {service.description}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-card p-3 text-xs">
                  <p className="font-semibold text-ink">
                    {service.pricingModelName}
                  </p>
                  <p className="mt-0.5 text-ink-secondary">
                    {service.pricingFormulaDescription}
                  </p>
                  <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                    Inputs: {service.primaryRateLabel} + {service.secondaryRateLabel}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="w-full"
                  disabled={savingKey === service.type}
                  variant={allowed ? "cta" : "outline"}
                  onClick={() => handleTogglePolicy(service.type)}
                >
                  {allowed
                    ? "Multiple vehicles allowed"
                    : "One vehicle per driver"}
                </Button>
              </div>
            );
          })}
        </div>

        {/* Desktop Services Table */}
        <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface/70 text-xs font-medium text-ink-secondary">
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Programmed pricing model</th>
                <th className="px-4 py-3">Rate inputs</th>
                <th className="px-4 py-3 text-right">Driver vehicle limit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {PLATFORM_SERVICES_LIST.map((service) => {
                const allowed = policy[service.type];
                return (
                  <tr
                    key={service.type}
                    className="transition-colors duration-150 ease-smooth hover:bg-raised/40"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-medium text-ink">{service.title}</div>
                      <div className="mt-0.5 text-xs text-ink-secondary">
                        {service.description}
                      </div>
                      <div className="mt-1 font-mono text-xs text-ink-muted">
                        {service.href}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="text-xs font-medium text-ink">
                        {service.pricingModelName}
                      </div>
                      <p className="mt-0.5 max-w-md text-xs text-ink-secondary">
                        {service.pricingFormulaDescription}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 align-top font-mono text-xs text-ink-secondary">
                      <div>{service.primaryRateLabel}</div>
                      <div className="text-ink-muted">
                        + {service.secondaryRateLabel}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingKey === service.type}
                        variant={allowed ? "cta" : "outline"}
                        onClick={() => handleTogglePolicy(service.type)}
                      >
                        {allowed
                          ? "Multiple vehicles allowed"
                          : "One vehicle per driver"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
