"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { OfferedService, ServiceType, VehicleType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUploader } from "@/components/ui/image-uploader";
import { useToast } from "@/components/ui/toast";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import {
  ALL_SERVICE_TYPES,
  PLATFORM_SERVICES,
  getVehicleServiceTypes,
} from "@/lib/services-catalog";
import {
  createDriverVehicleAction,
  updateDriverVehicleAction,
} from "@/server/actions/driver";
import {
  offersServiceType,
  type ServiceVehiclePolicy,
  type SiblingVehicleServiceInfo,
} from "@/server/services/service-policy";

export interface DriverVehicleFormModel {
  id: string;
  make: string;
  model: string;
  year: number;
  vehicleType: VehicleType;
  licensePlate: string;
  seats: number;
  transmission: string;
  hasAC: boolean;
  kmPerLiter: number;
  description: string;
  conditions: string;
  photos: string[];
  offeredService: OfferedService;
  serviceTypes: ServiceType[];
}

export function EditVehicleForm({
  vehicle,
  policy,
  otherVehicles,
  onCreated,
  embedded = false,
}: {
  vehicle: DriverVehicleFormModel | null;
  policy: ServiceVehiclePolicy;
  otherVehicles: SiblingVehicleServiceInfo[];
  onCreated?: (vehicleId: string) => void;
  embedded?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const lockedHolders = React.useMemo(() => {
    const map: Partial<Record<ServiceType, SiblingVehicleServiceInfo>> = {};
    for (const st of ALL_SERVICE_TYPES) {
      if (!policy[st]) {
        const holder = otherVehicles.find((v) => offersServiceType(v, st));
        if (holder) map[st] = holder;
      }
    }
    return map;
  }, [policy, otherVehicles]);

  const initialServices = React.useMemo<ServiceType[]>(() => {
    if (vehicle) return getVehicleServiceTypes(vehicle);
    const unlocked = ALL_SERVICE_TYPES.filter((st) => !lockedHolders[st]);
    if (unlocked.includes("WITHOUT_DRIVER")) return ["WITHOUT_DRIVER"];
    return unlocked.slice(0, 1);
  }, [vehicle, lockedHolders]);

  const [make, setMake] = React.useState(vehicle?.make ?? "");
  const [model, setModel] = React.useState(vehicle?.model ?? "");
  const [year, setYear] = React.useState(
    String(vehicle?.year ?? new Date().getFullYear())
  );
  const [vehicleType, setVehicleType] = React.useState<VehicleType>(
    vehicle?.vehicleType ?? "SEDAN"
  );
  const [licensePlate, setLicensePlate] = React.useState(
    vehicle?.licensePlate ?? ""
  );
  const [seats, setSeats] = React.useState(String(vehicle?.seats ?? 4));
  const [transmission, setTransmission] = React.useState(
    vehicle?.transmission ?? "Automatic"
  );
  const [hasAC, setHasAC] = React.useState(vehicle?.hasAC ?? true);
  const [kmPerLiter, setKmPerLiter] = React.useState(
    String(vehicle?.kmPerLiter ?? 14)
  );
  const [description, setDescription] = React.useState(
    vehicle?.description ?? ""
  );
  const [conditions, setConditions] = React.useState(vehicle?.conditions ?? "");
  const [photos, setPhotos] = React.useState<string[]>(vehicle?.photos ?? []);
  const [selectedServices, setSelectedServices] =
    React.useState<ServiceType[]>(initialServices);
  const [saving, setSaving] = React.useState(false);

  function toggleService(st: ServiceType) {
    if (lockedHolders[st]) return;
    setSelectedServices((prev) =>
      prev.includes(st) ? prev.filter((item) => item !== st) : [...prev, st]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedServices.length === 0) {
      toast("Select at least one service for this vehicle.", "error");
      return;
    }

    const payload = {
      make,
      model,
      year: Number(year),
      vehicleType,
      licensePlate,
      seats: Number(seats),
      transmission,
      hasAC,
      kmPerLiter: Number(kmPerLiter),
      description,
      conditions,
      photos,
      serviceTypes: selectedServices,
    };

    setSaving(true);
    if (vehicle) {
      const res = await updateDriverVehicleAction(vehicle.id, payload);
      setSaving(false);
      if (res.ok) {
        toast("Vehicle updated", "success");
        router.refresh();
      } else {
        toast(res.message, "error");
      }
    } else {
      const res = await createDriverVehicleAction(payload);
      setSaving(false);
      if (res.ok) {
        toast("Vehicle added", "success");
        onCreated?.(res.data.vehicleId);
        router.refresh();
      } else {
        toast(res.message, "error");
      }
    }
  }

  const formBody = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <div>
          <p className="text-sm font-medium text-ink">
            Available services for this vehicle
          </p>
          <p className="text-xs text-ink-secondary">
            Choose which platform services this vehicle offers. Pricing models
            are automatically matched to each service.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ALL_SERVICE_TYPES.map((st) => {
            const def = PLATFORM_SERVICES[st];
            const holder = lockedHolders[st];
            const checked = selectedServices.includes(st);
            return (
              <label
                key={st}
                className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
                  holder
                    ? "cursor-not-allowed border-border bg-raised/50 opacity-70"
                    : checked
                      ? "cursor-pointer border-primary bg-card"
                      : "cursor-pointer border-border bg-card"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={Boolean(holder)}
                  onChange={() => toggleService(st)}
                  className="mt-0.5 h-4 w-4 accent-primary"
                />
                <div className="min-w-0">
                  <div className="font-medium text-ink">{def.title}</div>
                  <div className="text-xs text-ink-muted">
                    {def.pricingModelName}
                  </div>
                  <div className="mt-0.5 text-xs text-ink-secondary">
                    {holder
                      ? `Locked — 1 vehicle per driver (active on ${holder.year} ${holder.make} ${holder.model} · ${holder.licensePlate})`
                      : policy[st]
                        ? "Allowed on multiple vehicles"
                        : "Allowed on 1 vehicle per driver"}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      <ImageUploader
        kind="vehicle"
        maxFiles={12}
        label="Vehicle photos (min 4)"
        value={photos}
        onChange={setPhotos}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium">Type</label>
          <Select
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value as VehicleType)}
          >
            {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map((vt) => (
              <option key={vt} value={vt}>
                {VEHICLE_TYPE_LABELS[vt]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Make</label>
          <Input
            value={make}
            onChange={(e) => setMake(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Model</label>
          <Input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-sm font-medium">Year</label>
          <Input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Plate</label>
          <Input
            value={licensePlate}
            onChange={(e) => setLicensePlate(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Seats</label>
          <Input
            type="number"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">km/L</label>
          <Input
            type="number"
            step="0.5"
            value={kmPerLiter}
            onChange={(e) => setKmPerLiter(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">Transmission</label>
          <Select
            value={transmission}
            onChange={(e) => setTransmission(e.target.value)}
          >
            <option value="Automatic">Automatic</option>
            <option value="Manual">Manual</option>
          </Select>
        </div>
        <div className="flex items-end pb-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={hasAC}
              onChange={(e) => setHasAC(e.target.checked)}
              className="h-5 w-5 accent-primary"
            />
            Air conditioning (A/C)
          </label>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">
          Rental conditions
        </label>
        <Textarea
          value={conditions}
          onChange={(e) => setConditions(e.target.value)}
          required
        />
      </div>

      <Button type="submit" variant="cta" disabled={saving}>
        {saving
          ? "Saving..."
          : vehicle
            ? "Save vehicle changes"
            : "Add vehicle"}
      </Button>
    </form>
  );

  if (embedded) return formBody;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {vehicle
            ? `Edit ${vehicle.year} ${vehicle.make} ${vehicle.model}`
            : "Add new vehicle"}
        </CardTitle>
      </CardHeader>
      <CardContent>{formBody}</CardContent>
    </Card>
  );
}
