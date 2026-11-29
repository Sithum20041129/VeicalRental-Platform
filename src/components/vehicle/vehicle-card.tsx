import Link from "next/link";
import { Users, Fuel, MapPin, UserCheck, KeyRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/money";
import { formatVehicleType } from "@/lib/utils";
import type { CatalogVehicleItem } from "@/server/services/catalog";

export function VehicleCard({
  vehicle,
  querySuffix = "",
}: {
  vehicle: CatalogVehicleItem;
  querySuffix?: string;
}) {
  const href = `/vehicles/${vehicle.slug}${querySuffix}`;

  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={vehicle.coverPhoto}
          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} in ${vehicle.homeCityName}`}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3">
          <Badge tone="blue">{formatVehicleType(vehicle.vehicleType)}</Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-heading text-lg font-bold text-ink group-hover:text-primary">
            {vehicle.year} {vehicle.make} {vehicle.model}
          </h3>
        </div>

        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
          <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>{vehicle.homeCityName}</span>
          {vehicle.operatingCityNames.length > 1 && (
            <span className="text-xs text-slate-400">
              +{vehicle.operatingCityNames.length - 1} cities
            </span>
          )}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {vehicle.seats} seats
          </span>
          <span className="inline-flex items-center gap-1">
            <Fuel className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            {vehicle.kmPerLiter} km/L
          </span>
          <span>{vehicle.transmission}</span>
        </div>

        <div className="mt-4 flex-1 border-t border-border pt-3 space-y-1.5">
          {vehicle.withDriverDailyRate !== null && (
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-1 text-slate-600">
                <UserCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                With Driver
              </span>
              <span className="font-bold text-ink">
                From {formatCurrency(vehicle.withDriverDailyRate, vehicle.currency)}/day
              </span>
            </div>
          )}
          {vehicle.selfDriveDailyRate !== null && (
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-1 text-slate-600">
                <KeyRound className="h-3.5 w-3.5 text-cta" aria-hidden="true" />
                Self-Drive
              </span>
              <span className="font-bold text-ink">
                From {formatCurrency(vehicle.selfDriveDailyRate, vehicle.currency)}/day
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
