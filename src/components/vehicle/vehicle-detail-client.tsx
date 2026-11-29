"use client";

import * as React from "react";
import {
  Check,
  Fuel,
  ShieldCheck,
  Snowflake,
  Settings2,
  Users,
  Calendar,
  Car,
} from "lucide-react";
import type { OfferedService, ServiceType, VehicleType } from "@prisma/client";
import { VehicleGallery } from "@/components/vehicle/vehicle-gallery";
import { DriverCard } from "@/components/vehicle/driver-card";
import { TripCheckWidget } from "@/components/booking/trip-check-widget";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/money";
import { formatVehicleType } from "@/lib/utils";
import type { CityOption } from "@/components/ui/city-combobox";

export interface VehicleDetailData {
  id: string;
  slug: string;
  make: string;
  model: string;
  year: number;
  vehicleType: VehicleType;
  seats: number;
  transmission: string;
  hasAC: boolean;
  kmPerLiter: number;
  description: string;
  conditions: string;
  photos: string[];
  offeredService: OfferedService;
  withDriverRates: { hourly: number; daily: number } | null;
  selfDriveRates: { hourly: number; daily: number } | null;
  currency: string;
  driver: {
    displayName: string;
    age: number | null;
    yearsExperience: number | null;
    bio: string | null;
    photoUrl: string | null;
    homeCityName: string;
    operatingCities: string[];
  };
}

export function VehicleDetailClient({
  vehicle,
  cities,
  currentUser,
  requireLicenseForSelfDrive,
  initialTrip,
}: {
  vehicle: VehicleDetailData;
  cities: CityOption[];
  currentUser: {
    id: string;
    emailVerifiedAt: string | null;
    licenseNumber: string | null;
    licensePhotoUrl: string | null;
  } | null;
  requireLicenseForSelfDrive: boolean;
  initialTrip?: {
    serviceType?: ServiceType;
    startCityId?: string;
    endCityId?: string;
    startTime?: string;
    endTime?: string;
  };
}) {
  const initialService: ServiceType =
    initialTrip?.serviceType ??
    (vehicle.offeredService === "WITHOUT_DRIVER"
      ? "WITHOUT_DRIVER"
      : "WITH_DRIVER");

  const [activeService, setActiveService] =
    React.useState<ServiceType>(initialService);

  const vehicleName = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const lowestDaily = [
    vehicle.withDriverRates?.daily,
    vehicle.selfDriveRates?.daily,
  ]
    .filter((n): n is number => typeof n === "number")
    .sort((a, b) => a - b)[0];

  const descriptionLines = vehicle.description
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const conditionLines = vehicle.conditions
    .split(/\n+|\.\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="pb-24 lg:pb-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left column: gallery, specs, driver card, descriptions */}
        <div className="space-y-6 lg:col-span-7">
          <VehicleGallery photos={vehicle.photos} vehicleName={vehicleName} />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{formatVehicleType(vehicle.vehicleType)}</Badge>
              <Badge tone="green">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Instant Confirmation
              </Badge>
            </div>
            <h1 className="mt-2 font-heading text-3xl font-extrabold text-ink">
              {vehicleName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Operates in: {vehicle.driver.operatingCities.join(", ")}
            </p>
          </div>

          {/* Specs grid (VEH-02) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-white p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Users className="h-4 w-4 text-primary" /> Seats
              </p>
              <p className="mt-1 text-base font-bold text-ink">
                {vehicle.seats} passengers
              </p>
            </div>
            <div className="rounded-xl border border-border bg-white p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Fuel className="h-4 w-4 text-primary" /> Fuel economy
              </p>
              <p className="mt-1 text-base font-bold text-ink">
                {vehicle.kmPerLiter} km/L
              </p>
            </div>
            <div className="rounded-xl border border-border bg-white p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Settings2 className="h-4 w-4 text-primary" /> Transmission
              </p>
              <p className="mt-1 text-base font-bold text-ink">
                {vehicle.transmission}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-white p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Snowflake className="h-4 w-4 text-primary" /> Air Conditioning
              </p>
              <p className="mt-1 text-base font-bold text-ink">
                {vehicle.hasAC ? "Full A/C" : "No A/C"}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-white p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="h-4 w-4 text-primary" /> Model Year
              </p>
              <p className="mt-1 text-base font-bold text-ink">{vehicle.year}</p>
            </div>
            <div className="rounded-xl border border-border bg-white p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Car className="h-4 w-4 text-primary" /> Category
              </p>
              <p className="mt-1 text-base font-bold text-ink">
                {formatVehicleType(vehicle.vehicleType)}
              </p>
            </div>
          </div>

          {/* Pricing table (VEH-04) */}
          <div className="rounded-2xl border border-border bg-white p-5">
            <h2 className="font-heading text-lg font-bold text-ink">Rates</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {vehicle.withDriverRates && (
                <div className="rounded-xl border border-border bg-surface p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                    With Driver
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-ink">
                    {formatCurrency(vehicle.withDriverRates.daily, vehicle.currency)}{" "}
                    <span className="text-xs font-normal text-slate-500">/ day</span>
                  </p>
                  <p className="text-xs text-slate-600">
                    Hourly: {formatCurrency(vehicle.withDriverRates.hourly, vehicle.currency)}
                    /hr
                  </p>
                </div>
              )}
              {vehicle.selfDriveRates && (
                <div className="rounded-xl border border-border bg-surface p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-cta">
                    Self-Drive
                  </p>
                  <p className="mt-1 text-lg font-extrabold text-ink">
                    {formatCurrency(vehicle.selfDriveRates.daily, vehicle.currency)}{" "}
                    <span className="text-xs font-normal text-slate-500">/ day</span>
                  </p>
                  <p className="text-xs text-slate-600">
                    Hourly: {formatCurrency(vehicle.selfDriveRates.hourly, vehicle.currency)}
                    /hr
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Progressive disclosure: Driver card appears when With Driver is active (VEH-05) */}
          {activeService === "WITH_DRIVER" && (
            <DriverCard
              displayName={vehicle.driver.displayName}
              age={vehicle.driver.age}
              yearsExperience={vehicle.driver.yearsExperience}
              bio={vehicle.driver.bio}
              photoUrl={vehicle.driver.photoUrl}
              homeCityName={vehicle.driver.homeCityName}
              operatingCities={vehicle.driver.operatingCities}
            />
          )}

          {/* Description & Conditions (VEH-03) */}
          <div className="rounded-2xl border border-border bg-white p-5 space-y-5">
            <div>
              <h2 className="font-heading text-lg font-bold text-ink">
                About this vehicle
              </h2>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                {descriptionLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-border pt-4">
              <h2 className="font-heading text-lg font-bold text-ink">
                Rental conditions
              </h2>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                {conditionLines.map((line, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right column: Sticky Trip Check Widget (VEH-07) */}
        <div id="trip-check-section" className="lg:col-span-5">
          <div className="lg:sticky lg:top-20">
            <TripCheckWidget
              vehicle={vehicle}
              cities={cities}
              currentUser={currentUser}
              requireLicenseForSelfDrive={requireLicenseForSelfDrive}
              initialTrip={initialTrip}
              onServiceChange={setActiveService}
            />
          </div>
        </div>
      </div>

      {/* Mobile sticky bottom bar (§8.4) */}
      {lowestDaily && (
        <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-between border-t border-border bg-white px-4 py-3 shadow-lg lg:hidden">
          <div>
            <p className="text-xs text-slate-500">From</p>
            <p className="font-heading text-base font-extrabold text-ink">
              {formatCurrency(lowestDaily, vehicle.currency)}/day
            </p>
          </div>
          <Button
            type="button"
            variant="cta"
            onClick={() => {
              document
                .getElementById("trip-check-section")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Check my trip
          </Button>
        </div>
      )}
    </div>
  );
}
