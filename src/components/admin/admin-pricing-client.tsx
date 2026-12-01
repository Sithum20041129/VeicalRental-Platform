"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Edit3, Trash2, X } from "lucide-react";
import type { ServiceType, VehicleType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/money";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import {
  ALL_SERVICE_TYPES,
  PLATFORM_SERVICES,
} from "@/lib/services-catalog";
import {
  saveGlobalPricingAction,
  setDriverPricingAction,
  removeDriverPricingAction,
  reviewPricingRequestAction,
} from "@/server/actions/admin";

const VEHICLE_TYPES: VehicleType[] = [
  "COMPACT",
  "SEDAN",
  "SUV",
  "VAN",
  "LUXURY",
  "MINI_BUS",
];

export interface GlobalMatrixCell {
  vehicleType: VehicleType;
  serviceType: ServiceType;
  hourlyRate: number;
  dailyRate: number;
}

export interface PendingRequestItem {
  id: string;
  vehicleId: string;
  vehicleName: string;
  vehicleType: VehicleType;
  driverName: string;
  serviceType: ServiceType;
  requestedHourly: number;
  requestedDaily: number;
  currentHourly: number;
  currentDaily: number;
  requestedAt: string;
}

export interface DriverOverrideItem {
  id: string;
  vehicleId: string;
  vehicleName: string;
  driverName: string;
  serviceType: ServiceType;
  hourlyRate: number;
  dailyRate: number;
  setBy: string;
}

export interface VehicleOption {
  id: string;
  label: string;
}

export function AdminPricingClient({
  initialTab,
  matrix,
  overrides,
  requests,
  vehicles,
  currency,
  guardrailPercent,
}: {
  initialTab: "global" | "overrides" | "requests";
  matrix: GlobalMatrixCell[];
  overrides: DriverOverrideItem[];
  requests: PendingRequestItem[];
  vehicles: VehicleOption[];
  currency: string;
  guardrailPercent: number;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [tab, setTab] = React.useState(initialTab);

  // Global Matrix state
  const [grid, setGrid] = React.useState<Record<string, { hourly: string; daily: string }>>(
    () => {
      const m: Record<string, { hourly: string; daily: string }> = {};
      for (const vt of VEHICLE_TYPES) {
        for (const st of ALL_SERVICE_TYPES) {
          const found = matrix.find(
            (c) => c.vehicleType === vt && c.serviceType === st
          );
          m[`${vt}:${st}`] = {
            hourly: found ? String(found.hourlyRate) : "0",
            daily: found ? String(found.dailyRate) : "0",
          };
        }
      }
      return m;
    }
  );
  const [dirtyMatrix, setDirtyMatrix] = React.useState(false);
  const [savingMatrix, setSavingMatrix] = React.useState(false);

  // Override form state
  const [ovVehicleId, setOvVehicleId] = React.useState(vehicles[0]?.id ?? "");
  const [ovServiceType, setOvServiceType] =
    React.useState<ServiceType>("WITH_DRIVER");
  const [ovHourly, setOvHourly] = React.useState("2500");
  const [ovDaily, setOvDaily] = React.useState("20000");
  const [savingOverride, setSavingOverride] = React.useState(false);

  // Request review state
  const [editingReqId, setEditingReqId] = React.useState<string | null>(null);
  const [editHourly, setEditHourly] = React.useState("");
  const [editDaily, setEditDaily] = React.useState("");
  const [rejectingReqId, setRejectingReqId] = React.useState<string | null>(null);
  const [rejectNote, setRejectNote] = React.useState("");
  const [reviewingId, setReviewingId] = React.useState<string | null>(null);

  function updateCell(
    vt: VehicleType,
    st: ServiceType,
    field: "hourly" | "daily",
    val: string
  ) {
    setDirtyMatrix(true);
    setGrid((prev) => ({
      ...prev,
      [`${vt}:${st}`]: {
        ...prev[`${vt}:${st}`],
        [field]: val,
      },
    }));
  }

  async function saveMatrix() {
    setSavingMatrix(true);
    const items: Array<{
      vehicleType: VehicleType;
      serviceType: ServiceType;
      hourlyRate: number;
      dailyRate: number;
    }> = [];
    for (const vt of VEHICLE_TYPES) {
      for (const st of ALL_SERVICE_TYPES) {
        const cell = grid[`${vt}:${st}`];
        if (!cell) continue;
        const hourlyRate = Number(cell.hourly);
        const dailyRate = Number(cell.daily);
        if (hourlyRate > 0 && dailyRate > 0) {
          items.push({
            vehicleType: vt,
            serviceType: st,
            hourlyRate,
            dailyRate,
          });
        }
      }
    }
    const res = await saveGlobalPricingAction({ items });
    setSavingMatrix(false);
    if (res.ok) {
      setDirtyMatrix(false);
      toast("Global pricing matrix saved", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleAddOverride(e: React.FormEvent) {
    e.preventDefault();
    setSavingOverride(true);
    const res = await setDriverPricingAction({
      vehicleId: ovVehicleId,
      serviceType: ovServiceType,
      hourlyRate: Number(ovHourly),
      dailyRate: Number(ovDaily),
    });
    setSavingOverride(false);
    if (res.ok) {
      toast("Driver override saved", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleRemoveOverride(
    vehicleId: string,
    serviceType: ServiceType
  ) {
    const res = await removeDriverPricingAction(vehicleId, serviceType);
    if (res.ok) {
      toast("Reverted to global standard pricing", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  async function handleReview(
    reqId: string,
    decision: "APPROVE" | "EDIT_AND_APPROVE" | "REJECT"
  ) {
    setReviewingId(reqId);
    const res = await reviewPricingRequestAction({
      requestId: reqId,
      decision,
      ...(decision === "EDIT_AND_APPROVE"
        ? { hourlyRate: Number(editHourly), dailyRate: Number(editDaily) }
        : {}),
      ...(decision === "REJECT" ? { adminNote: rejectNote } : {}),
    });
    setReviewingId(null);
    if (res.ok) {
      setEditingReqId(null);
      setRejectingReqId(null);
      setRejectNote("");
      toast(
        decision === "REJECT" ? "Request rejected" : "Request approved & active",
        "success"
      );
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        <Button
          type="button"
          variant={tab === "global" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("global")}
        >
          Global Matrix
        </Button>
        <Button
          type="button"
          variant={tab === "overrides" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("overrides")}
        >
          Driver Overrides ({overrides.length})
        </Button>
        <Button
          type="button"
          variant={tab === "requests" ? "primary" : "outline"}
          size="sm"
          onClick={() => setTab("requests")}
        >
          Requests Inbox
          {requests.length > 0 && (
            <span className="ml-1 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
              {requests.length}
            </span>
          )}
        </Button>
      </div>

      {tab === "global" && (
        <div className="space-y-4">
          {ALL_SERVICE_TYPES.map((st) => {
            const def = PLATFORM_SERVICES[st];
            return (
              <Card key={st}>
                <CardHeader>
                  <CardTitle>
                    {def.title} — Standard Rates ({currency})
                  </CardTitle>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {def.pricingModelName}: {def.pricingFormulaDescription}
                  </p>
                </CardHeader>
                <CardContent className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs font-medium text-ink-secondary">
                        <th className="py-2 pr-4">Vehicle type</th>
                        <th className="py-2 pr-4">{def.primaryRateLabel}</th>
                        <th className="py-2">{def.secondaryRateLabel}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {VEHICLE_TYPES.map((vt) => (
                        <tr key={`${vt}:${st}`}>
                          <td className="py-3 pr-4 font-medium text-ink">
                            {VEHICLE_TYPE_LABELS[vt]}
                          </td>
                          <td className="py-3 pr-4">
                            <Input
                              type="number"
                              min={0.01}
                              step="0.01"
                              aria-label={`${vt} ${def.title} ${def.primaryRateLabel}`}
                              value={grid[`${vt}:${st}`]?.daily ?? "0"}
                              onChange={(e) =>
                                updateCell(vt, st, "daily", e.target.value)
                              }
                              className="w-36 font-mono"
                            />
                          </td>
                          <td className="py-3">
                            <Input
                              type="number"
                              min={0.01}
                              step="0.01"
                              aria-label={`${vt} ${def.title} ${def.secondaryRateLabel}`}
                              value={grid[`${vt}:${st}`]?.hourly ?? "0"}
                              onChange={(e) =>
                                updateCell(vt, st, "hourly", e.target.value)
                              }
                              className="w-36 font-mono"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            );
          })}

          {dirtyMatrix && (
            <div className="sticky bottom-4 flex items-center justify-between rounded-2xl border border-primary/30 bg-card px-5 py-3 shadow-lg">
              <p className="text-sm font-medium text-ink">
                You have unsaved changes to the global pricing matrix.
              </p>
              <Button
                type="button"
                variant="cta"
                disabled={savingMatrix}
                onClick={saveMatrix}
              >
                {savingMatrix ? "Saving..." : "Save changes"}
              </Button>
            </div>
          )}
        </div>
      )}

      {tab === "overrides" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Set Driver-Specific Override</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleAddOverride}
                className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-end"
              >
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold">
                    Vehicle
                  </label>
                  <Select
                    value={ovVehicleId}
                    onChange={(e) => setOvVehicleId(e.target.value)}
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Service
                  </label>
                  <Select
                    value={ovServiceType}
                    onChange={(e) =>
                      setOvServiceType(e.target.value as ServiceType)
                    }
                  >
                    {ALL_SERVICE_TYPES.map((st) => (
                      <option key={st} value={st}>
                        {PLATFORM_SERVICES[st].title}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">
                    {PLATFORM_SERVICES[ovServiceType].secondaryRateLabel} /{" "}
                    {PLATFORM_SERVICES[ovServiceType].primaryRateLabel}
                  </label>
                  <div className="flex gap-1.5">
                    <Input
                      type="number"
                      min={0.01}
                      step="0.01"
                      value={ovHourly}
                      onChange={(e) => setOvHourly(e.target.value)}
                      placeholder={PLATFORM_SERVICES[ovServiceType].secondaryRateLabel}
                    />
                    <Input
                      type="number"
                      min={0.01}
                      step="0.01"
                      value={ovDaily}
                      onChange={(e) => setOvDaily(e.target.value)}
                      placeholder={PLATFORM_SERVICES[ovServiceType].primaryRateLabel}
                    />
                  </div>
                </div>
                <Button type="submit" variant="cta" disabled={savingOverride}>
                  {savingOverride ? "Saving..." : "Set override"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Overrides</CardTitle>
            </CardHeader>
            <CardContent>
              {overrides.length === 0 ? (
                <p className="text-sm text-slate-500">
                  All vehicles are currently using global standard rates.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {overrides.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="font-bold text-ink text-sm">
                          {o.vehicleName} · {o.driverName}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {PLATFORM_SERVICES[o.serviceType].title} ·{" "}
                          {formatCurrency(o.dailyRate, currency)}
                          {PLATFORM_SERVICES[o.serviceType].primaryRateUnit} ·{" "}
                          {formatCurrency(o.hourlyRate, currency)}
                          {PLATFORM_SERVICES[o.serviceType].secondaryRateUnit} (set by{" "}
                          {o.setBy})
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          handleRemoveOverride(o.vehicleId, o.serviceType)
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" />
                        Revert to standard
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "requests" && (
        <div className="space-y-4">
          {requests.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-slate-500">
                No pending pricing requests!
              </CardContent>
            </Card>
          ) : (
            requests.map((req) => {
              const diffPct =
                req.currentDaily > 0
                  ? Math.round(
                      ((req.requestedDaily - req.currentDaily) /
                        req.currentDaily) *
                        100
                    )
                  : 0;
              const hitsGuardrail = Math.abs(diffPct) > guardrailPercent;

              return (
                <Card key={req.id}>
                  <CardContent className="pt-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-heading text-lg font-bold text-ink">
                          {req.driverName} — {req.vehicleName}
                        </h3>
                        <p className="text-xs text-ink-muted">
                          {PLATFORM_SERVICES[req.serviceType].title} · Requested{" "}
                          {new Date(req.requestedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge tone={diffPct >= 0 ? "amber" : "blue"}>
                        {diffPct >= 0 ? `+${diffPct}%` : `${diffPct}%`} vs
                        current
                      </Badge>
                    </div>

                    {hitsGuardrail && (
                      <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-warning-bg px-3 py-2 text-xs font-semibold text-amber-950">
                        <AlertTriangle className="h-4 w-4 text-warning" />
                        <span>
                          Guardrail notice: Requested rate differs by more than{" "}
                          {guardrailPercent}% from current rate.
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl bg-surface p-3.5 text-sm">
                      <div>
                        <p className="text-xs text-ink-muted">Current rate</p>
                        <p className="font-mono font-medium text-ink">
                          {formatCurrency(req.currentDaily, currency)}
                          {PLATFORM_SERVICES[req.serviceType].primaryRateUnit} ·{" "}
                          {formatCurrency(req.currentHourly, currency)}
                          {PLATFORM_SERVICES[req.serviceType].secondaryRateUnit}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-ink-muted">Requested rate</p>
                        <p className="font-mono font-medium text-primary">
                          {formatCurrency(req.requestedDaily, currency)}
                          {PLATFORM_SERVICES[req.serviceType].primaryRateUnit} ·{" "}
                          {formatCurrency(req.requestedHourly, currency)}
                          {PLATFORM_SERVICES[req.serviceType].secondaryRateUnit}
                        </p>
                      </div>
                    </div>

                    {editingReqId === req.id && (
                      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-surface p-3">
                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Adjusted {PLATFORM_SERVICES[req.serviceType].secondaryRateLabel}
                          </label>
                          <Input
                            type="number"
                            min={0.01}
                            step="0.01"
                            value={editHourly}
                            onChange={(e) => setEditHourly(e.target.value)}
                            className="w-32"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium">
                            Adjusted {PLATFORM_SERVICES[req.serviceType].primaryRateLabel}
                          </label>
                          <Input
                            type="number"
                            min={0.01}
                            step="0.01"
                            value={editDaily}
                            onChange={(e) => setEditDaily(e.target.value)}
                            className="w-32"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="cta"
                          size="sm"
                          disabled={reviewingId === req.id}
                          onClick={() => handleReview(req.id, "EDIT_AND_APPROVE")}
                        >
                          Save &amp; Approve
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingReqId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}

                    {rejectingReqId === req.id && (
                      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-red-200 bg-red-50/50 p-3">
                        <div className="flex-1 min-w-[200px]">
                          <label className="mb-1 block text-xs font-semibold text-danger">
                            Rejection reason (shown to driver, required)
                          </label>
                          <Input
                            value={rejectNote}
                            onChange={(e) => setRejectNote(e.target.value)}
                            placeholder="e.g. Rate exceeds regional guideline..."
                          />
                        </div>
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          disabled={reviewingId === req.id}
                          onClick={() => handleReview(req.id, "REJECT")}
                        >
                          Confirm Reject
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setRejectingReqId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="cta"
                        size="sm"
                        disabled={reviewingId === req.id}
                        onClick={() => handleReview(req.id, "APPROVE")}
                      >
                        <Check className="h-4 w-4" />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setRejectingReqId(null);
                          setEditingReqId(req.id);
                          setEditHourly(String(req.requestedHourly));
                          setEditDaily(String(req.requestedDaily));
                        }}
                      >
                        <Edit3 className="h-4 w-4" />
                        Edit &amp; Approve
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setEditingReqId(null);
                          setRejectingReqId(req.id);
                        }}
                      >
                        <X className="h-4 w-4" />
                        Reject
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
