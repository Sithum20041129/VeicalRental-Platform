"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { ListingToggle } from "@/components/driver/listing-toggle";
import {
  EditVehicleForm,
  type DriverVehicleFormModel,
} from "@/components/driver/edit-vehicle-form";
import {
  formatServiceTypeLabel,
  getVehicleServiceTypes,
} from "@/lib/services-catalog";
import type { ServiceVehiclePolicy } from "@/server/services/service-policy";

export interface DriverVehicleItem extends DriverVehicleFormModel {
  isListed: boolean;
}

export function DriverVehiclesClient({
  vehicles,
  policy,
}: {
  vehicles: DriverVehicleItem[];
  policy: ServiceVehiclePolicy;
}) {
  const [selectedId, setSelectedId] = React.useState<string>(
    vehicles[0]?.id ?? ""
  );
  const [addOpen, setAddOpen] = React.useState(false);

  const selectedVehicle =
    vehicles.find((v) => v.id === selectedId) ?? vehicles[0] ?? null;

  const otherVehiclesForSelected = vehicles
    .filter((v) => v.id !== selectedVehicle?.id)
    .map((v) => ({
      id: v.id,
      year: v.year,
      make: v.make,
      model: v.model,
      licensePlate: v.licensePlate,
      offeredService: v.offeredService,
      serviceTypes: v.serviceTypes,
    }));

  const allVehiclesInfo = vehicles.map((v) => ({
    id: v.id,
    year: v.year,
    make: v.make,
    model: v.model,
    licensePlate: v.licensePlate,
    offeredService: v.offeredService,
    serviceTypes: v.serviceTypes,
  }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {vehicles.map((v) => {
            const active = selectedVehicle?.id === v.id;
            const serviceSummary = getVehicleServiceTypes(v)
              .map(formatServiceTypeLabel)
              .join(", ");
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedId(v.id)}
                className={`rounded-xl border px-3.5 py-2 text-left text-sm transition-colors duration-150 ease-smooth ${
                  active
                    ? "border-primary bg-card font-medium text-ink shadow-[0_1px_2px_rgba(31,27,22,0.05)]"
                    : "border-border bg-surface text-ink-secondary hover:bg-raised hover:text-ink"
                }`}
              >
                <div>
                  {v.year} {v.make} {v.model}
                </div>
                <div className="mt-0.5 font-mono text-xs text-ink-muted">
                  {v.licensePlate} · {serviceSummary}
                </div>
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="cta"
          size="sm"
          onClick={() => setAddOpen(true)}
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          <span>Add a new car</span>
        </Button>
      </div>

      {selectedVehicle && (
        <>
          <div className="flex justify-end">
            <ListingToggle
              vehicleId={selectedVehicle.id}
              initialListed={selectedVehicle.isListed}
            />
          </div>

          <EditVehicleForm
            key={selectedVehicle.id}
            vehicle={selectedVehicle}
            policy={policy}
            otherVehicles={otherVehiclesForSelected}
          />
        </>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-3xl">
          <div className="space-y-4">
            <div className="pr-8">
              <DialogTitle className="text-xl font-medium text-ink">
                Add a new car
              </DialogTitle>
              <DialogDescription className="text-xs text-ink-secondary">
                Choose the services available for this vehicle and fill in its
                details.
              </DialogDescription>
            </div>

            <EditVehicleForm
              key={addOpen ? "add-open" : "add-closed"}
              embedded
              vehicle={null}
              policy={policy}
              otherVehicles={allVehiclesInfo}
              onCreated={(id) => {
                setAddOpen(false);
                setSelectedId(id);
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
