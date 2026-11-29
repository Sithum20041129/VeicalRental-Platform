"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { VehicleType } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ImageUploader } from "@/components/ui/image-uploader";
import { useToast } from "@/components/ui/toast";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import { updateDriverVehicleAction } from "@/server/actions/driver";

export function EditVehicleForm({
  vehicle,
}: {
  vehicle: {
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
  };
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [make, setMake] = React.useState(vehicle.make);
  const [model, setModel] = React.useState(vehicle.model);
  const [year, setYear] = React.useState(String(vehicle.year));
  const [vehicleType, setVehicleType] = React.useState<VehicleType>(
    vehicle.vehicleType
  );
  const [licensePlate, setLicensePlate] = React.useState(vehicle.licensePlate);
  const [seats, setSeats] = React.useState(String(vehicle.seats));
  const [transmission, setTransmission] = React.useState(vehicle.transmission);
  const [hasAC, setHasAC] = React.useState(vehicle.hasAC);
  const [kmPerLiter, setKmPerLiter] = React.useState(String(vehicle.kmPerLiter));
  const [description, setDescription] = React.useState(vehicle.description);
  const [conditions, setConditions] = React.useState(vehicle.conditions);
  const [photos, setPhotos] = React.useState<string[]>(vehicle.photos);
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateDriverVehicleAction(vehicle.id, {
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
    });
    setSaving(false);
    if (res.ok) {
      toast("Vehicle updated", "success");
      router.refresh();
    } else {
      toast(res.message, "error");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Vehicle Details &amp; Photos</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <ImageUploader
            kind="vehicle"
            maxFiles={12}
            label="Vehicle photos (min 4)"
            value={photos}
            onChange={setPhotos}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-semibold">Type</label>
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
              <label className="mb-1 block text-sm font-semibold">Make</label>
              <Input
                value={make}
                onChange={(e) => setMake(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Model</label>
              <Input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-semibold">Year</label>
              <Input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Plate</label>
              <Input
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">Seats</label>
              <Input
                type="number"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold">km/L</label>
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
              <label className="mb-1 block text-sm font-semibold">
                Transmission
              </label>
              <Select
                value={transmission}
                onChange={(e) => setTransmission(e.target.value)}
              >
                <option value="Automatic">Automatic</option>
                <option value="Manual">Manual</option>
              </Select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm font-semibold">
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
            <label className="mb-1 block text-sm font-semibold">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">
              Rental conditions
            </label>
            <Textarea
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              required
            />
          </div>

          <Button type="submit" variant="cta" disabled={saving}>
            {saving ? "Saving..." : "Save vehicle changes"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
