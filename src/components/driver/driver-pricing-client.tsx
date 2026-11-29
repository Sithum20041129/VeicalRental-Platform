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
    String(currentForType?.hourlyRate ?? 2000)
  );
  const [dailyRate, setDailyRate] = React.useState(
    String(currentForType?.dailyRate ?? 16000)
  );
  const [submitting, setSubmitting] = React.useState(false);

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
    <div className="space-y-6 max-w-4xl">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {effectiveRates.map((r) => (
          <Card key={r.serviceType}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                {r.serviceType === "WITH_DRIVER"
                  ? "With Driver (Active Rate)"
                  : "Self-Drive (Active Rate)"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {r.source === "NONE" ? (
                <p className="text-sm text-amber-700">
                  No rate configured yet.
                </p>
              ) : (
                <>
                  <p className="font-heading text-2xl font-extrabold text-ink">
                    {formatCurrency(r.dailyRate, currency)}/day
                  </p>
                  <p className="text-sm text-slate-600">
                    Hourly: {formatCurrency(r.hourlyRate, currency)}/hr
                  </p>
                  <p className="mt-2 text-xs font-semibold text-primary">
                    {r.source === "DRIVER"
                      ? "Custom approved rate"
                      : "Company standard rate"}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Request a Rate Change</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Service type
                </label>
                <Select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value as ServiceType)}
                >
                  {offeredServices.map((st) => (
                    <option key={st} value={st}>
                      {st === "WITH_DRIVER" ? "With Driver" : "Self-Drive"}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Requested hourly ({currency})
                </label>
                <Input
                  type="number"
                  min={1}
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold">
                  Requested daily ({currency})
                </label>
                <Input
                  type="number"
                  min={1}
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  required
                />
              </div>
            </div>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit pricing request"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Request History</CardTitle>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <p className="text-sm text-slate-500">
              No pricing change requests submitted yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-semibold text-ink text-sm">
                      {req.serviceType === "WITH_DRIVER"
                        ? "With Driver"
                        : "Self-Drive"}{" "}
                      · {formatCurrency(req.dailyRate, currency)}/day (
                      {formatCurrency(req.hourlyRate, currency)}/hr)
                    </p>
                    {req.adminNote && (
                      <p className="mt-1 text-xs text-slate-600">
                        Admin note: {req.adminNote}
                      </p>
                    )}
                  </div>
                  <RequestStatusBadge status={req.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
