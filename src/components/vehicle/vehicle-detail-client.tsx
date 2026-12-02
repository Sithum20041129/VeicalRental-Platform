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
import { ALL_SERVICE_TYPES, PLATFORM_SERVICES } from "@/lib/services-catalog";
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
  serviceTypes: ServiceType[];
  serviceRates: Record<ServiceType, { hourly: number; daily: number } | null>;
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
  const offeredTypes =
    vehicle.serviceTypes.length > 0 ? vehicle.serviceTypes : (["WITH_DRIVER"] as ServiceType[]);

  const initialService: ServiceType =
    initialTrip?.serviceType && offeredTypes.includes(initialTrip.serviceType)
      ? initialTrip.serviceType
      : offeredTypes[0];

  const [activeService, setActiveService] =
    React.useState<ServiceType>(initialService);

  const vehicleName = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const lowestDaily = ALL_SERVICE_TYPES.map((st) => vehicle.serviceRates[st]?.daily)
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
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-heading text-lg font-semibold text-ink">
              Services &amp; rates
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {offeredTypes.map((st) => {
                const rates = vehicle.serviceRates[st];
                const def = PLATFORM_SERVICES[st];
                if (!rates || !def) return null;
                const isSelected = activeService === st;
                return (
                  <div
                    key={st}
                    className={`rounded-xl border p-3.5 ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border bg-surface"
                    }`}
                  >
                    <p className="text-xs font-semibold text-primary">
                      {def.title}
                    </p>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-ink">
                      {formatCurrency(rates.daily, vehicle.currency)}{" "}
                      <span className="font-sans text-xs font-normal text-ink-muted">
                        {def.primaryRateUnit}
                      </span>
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {def.secondaryRateLabel}:{" "}
                      <span className="font-mono tabular-nums">
                        {formatCurrency(rates.hourly, vehicle.currency)}
                        {def.secondaryRateUnit}
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {def.pricingModelName}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progressive disclosure: Driver card appears for chauffeur-led services (VEH-05) */}
          {activeService !== "WITHOUT_DRIVER" && (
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
        <div
          className={`fixed left-0 right-0 z-30 flex items-center justify-between border-t border-border bg-card/95 px-4 py-3 backdrop-blur-md shadow-lg lg:hidden ${
            currentUser ? "bottom-16" : "bottom-0"
          }`}
        >
          <div>
            <p className="text-xs text-ink-muted">From</p>
            <p className="font-mono text-base font-bold tabular-nums text-ink">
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
