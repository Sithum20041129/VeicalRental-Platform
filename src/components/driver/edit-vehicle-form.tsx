"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { OfferedService, VehicleType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUploader } from "@/components/ui/image-uploader";
import { useToast } from "@/components/ui/toast";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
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

  const withDriverHolder = !policy.WITH_DRIVER
    ? otherVehicles.find((v) =>
        offersServiceType(v.offeredService, "WITH_DRIVER")
      )
    : undefined;
  const selfDriveHolder = !policy.WITHOUT_DRIVER
    ? otherVehicles.find((v) =>
        offersServiceType(v.offeredService, "WITHOUT_DRIVER")
      )
    : undefined;

  const defaultWithDriver = vehicle
    ? offersServiceType(vehicle.offeredService, "WITH_DRIVER")
    : !withDriverHolder;
  const defaultSelfDrive = vehicle
    ? offersServiceType(vehicle.offeredService, "WITHOUT_DRIVER")
    : !selfDriveHolder && Boolean(withDriverHolder);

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
  const [offerWithDriver, setOfferWithDriver] = React.useState(defaultWithDriver);
  const [offerSelfDrive, setOfferSelfDrive] = React.useState(defaultSelfDrive);
  const [saving, setSaving] = React.useState(false);

  function resolveOfferedService(): OfferedService | null {
    if (offerWithDriver && offerSelfDrive) return "BOTH";
    if (offerWithDriver) return "WITH_DRIVER";
    if (offerSelfDrive) return "WITHOUT_DRIVER";
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const offeredService = resolveOfferedService();
    if (!offeredService) {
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
      offeredService,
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
      <div className="rounded-xl border border-border bg-surface p-4 space-y-3">
        <div>
          <p className="text-sm font-medium text-ink">
            Available services for this vehicle
          </p>
          <p className="text-xs text-ink-secondary">
            Select which services customers can book on this vehicle.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label
            className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
              withDriverHolder
                ? "cursor-not-allowed border-border bg-raised/50 opacity-70"
                : offerWithDriver
                  ? "cursor-pointer border-primary bg-card"
                  : "cursor-pointer border-border bg-card"
            }`}
          >
            <input
              type="checkbox"
              checked={offerWithDriver}
              disabled={Boolean(withDriverHolder)}
              onChange={(e) => setOfferWithDriver(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <div>
              <div className="font-medium text-ink">With driver</div>
              <div className="text-xs text-ink-secondary">
                {withDriverHolder
                  ? `Locked — 1 vehicle per driver (active on ${withDriverHolder.year} ${withDriverHolder.make} ${withDriverHolder.model} · ${withDriverHolder.licensePlate})`
                  : policy.WITH_DRIVER
                    ? "Allowed on multiple vehicles"
                    : "Allowed on 1 vehicle per driver"}
              </div>
            </div>
          </label>

          <label
            className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
              selfDriveHolder
                ? "cursor-not-allowed border-border bg-raised/50 opacity-70"
                : offerSelfDrive
                  ? "cursor-pointer border-primary bg-card"
                  : "cursor-pointer border-border bg-card"
            }`}
          >
            <input
              type="checkbox"
              checked={offerSelfDrive}
              disabled={Boolean(selfDriveHolder)}
              onChange={(e) => setOfferSelfDrive(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <div>
              <div className="font-medium text-ink">Self-drive</div>
              <div className="text-xs text-ink-secondary">
                {selfDriveHolder
                  ? `Locked — 1 vehicle per driver (active on ${selfDriveHolder.year} ${selfDriveHolder.make} ${selfDriveHolder.model} · ${selfDriveHolder.licensePlate})`
                  : policy.WITHOUT_DRIVER
                    ? "Allowed on multiple vehicles"
                    : "Allowed on 1 vehicle per driver"}
              </div>
            </div>
          </label>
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
