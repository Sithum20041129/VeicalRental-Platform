"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { RequestStatus, ServiceType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RequestStatusBadge } from "@/components/ui/status-badge";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/money";
import { PLATFORM_SERVICES } from "@/lib/services-catalog";
import { submitPricingRequestAction } from "@/server/actions/driver";

export function DriverPricingClient({
  vehicleId,
  offeredServices,
  effectiveRates,
  requests,
  currency,
}: {
  vehicleId: string;
  offeredServices: ServiceType[];
  effectiveRates: Array<{
    serviceType: ServiceType;
    hourlyRate: number;
    dailyRate: number;
    source: "DRIVER" | "GLOBAL" | "NONE";
  }>;
  requests: Array<{
    id: string;
    serviceType: ServiceType;
    hourlyRate: number;
    dailyRate: number;
    status: RequestStatus;
    adminNote: string | null;
    requestedAt: string;
  }>;
  currency: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [serviceType, setServiceType] = React.useState<ServiceType>(
    offeredServices[0] ?? "WITH_DRIVER"
  );
  const currentForType = effectiveRates.find(
    (r) => r.serviceType === serviceType
  );
  const [hourlyRate, setHourlyRate] = React.useState(
    String(currentForType?.hourlyRate ?? 5)
  );
  const [dailyRate, setDailyRate] = React.useState(
    String(currentForType?.dailyRate ?? 45)
  );
  const [submitting, setSubmitting] = React.useState(false);

  const selectedDef = PLATFORM_SERVICES[serviceType];

  function handleServiceChange(next: ServiceType) {
    setServiceType(next);
    const match = effectiveRates.find((r) => r.serviceType === next);
    if (match) {
      setHourlyRate(String(match.hourlyRate));
      setDailyRate(String(match.dailyRate));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await submitPricingRequestAction({
      vehicleId,
      serviceType,
      hourlyRate: Number(hourlyRate),
      dailyRate: Number(dailyRate),
    });
    setSubmitting(false);
    if (res.ok) {
      toast("Pricing request submitted for admin review", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {effectiveRates.map((r) => {
          const def = PLATFORM_SERVICES[r.serviceType];
          return (
            <Card key={r.serviceType}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{def.title}</CardTitle>
                <p className="text-xs text-ink-muted">{def.pricingModelName}</p>
              </CardHeader>
              <CardContent>
                {r.source === "NONE" ? (
                  <p className="text-sm text-warning">
                    No rate configured yet.
                  </p>
                ) : (
                  <>
                    <p className="font-mono text-2xl font-medium tabular-nums text-ink">
                      {formatCurrency(r.dailyRate, currency)}
                      {def.primaryRateUnit}
                    </p>
                    <p className="mt-0.5 font-mono text-sm tabular-nums text-ink-secondary">
                      {def.secondaryRateLabel}:{" "}
                      {formatCurrency(r.hourlyRate, currency)}
                      {def.secondaryRateUnit}
                    </p>
                    <p className="mt-2 text-xs font-medium text-primary">
                      {r.source === "DRIVER"
                        ? "Custom approved rate"
                        : "Company standard rate"}
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Request a rate change</CardTitle>
          <p className="mt-1 text-xs text-ink-secondary">
            {selectedDef.pricingFormulaDescription}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Service
                </label>
                <Select
                  value={serviceType}
                  onChange={(e) =>
                    handleServiceChange(e.target.value as ServiceType)
                  }
                >
                  {offeredServices.map((st) => (
                    <option key={st} value={st}>
                      {PLATFORM_SERVICES[st].title}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {selectedDef.primaryRateLabel} ({currency})
                </label>
                <Input
                  type="number"
                  min={0.01}
                  step="0.01"
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {selectedDef.secondaryRateLabel} ({currency})
                </label>
                <Input
                  type="number"
                  min={0.01}
                  step="0.01"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  required
                />
              </div>
            </div>
            <Button type="submit" variant="cta" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit pricing request"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Request history</CardTitle>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="text-sm text-ink-muted">
              No pricing change requests submitted yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {requests.map((req) => {
                const def = PLATFORM_SERVICES[req.serviceType];
                return (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {def.title} ·{" "}
                        <span className="font-mono tabular-nums">
                          {formatCurrency(req.dailyRate, currency)}
                          {def.primaryRateUnit} (
                          {formatCurrency(req.hourlyRate, currency)}
                          {def.secondaryRateUnit})
                        </span>
                      </p>
                      {req.adminNote && (
                        <p className="mt-1 text-xs text-ink-secondary">
                          Admin note: {req.adminNote}
                        </p>
                      )}
                    </div>
                    <RequestStatusBadge status={req.status} />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
