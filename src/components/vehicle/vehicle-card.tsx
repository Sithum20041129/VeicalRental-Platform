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
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(31,27,22,0.05)] transition-[border-color,box-shadow] duration-150 ease-smooth hover:border-ink/20 hover:shadow-[0_8px_24px_rgba(31,27,22,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-raised">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={vehicle.coverPhoto}
          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} in ${vehicle.homeCityName}`}
          className="h-full w-full object-cover"
        />
        <div className="absolute left-3 top-3">
          <Badge tone="neutral">{formatVehicleType(vehicle.vehicleType)}</Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-medium text-ink transition-colors duration-150 ease-smooth group-hover:text-primary">
          {vehicle.year} {vehicle.make} {vehicle.model}
        </h3>

        <p className="mt-1 flex items-center gap-2 text-sm text-ink-secondary">
          <MapPin className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
          <span>{vehicle.homeCityName}</span>
          {vehicle.operatingCityNames.length > 1 && (
            <span className="font-mono text-xs text-ink-muted">
              +{vehicle.operatingCityNames.length - 1} cities
            </span>
          )}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            <span className="tabular-nums">{vehicle.seats} seats</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Fuel className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            <span className="tabular-nums">{vehicle.kmPerLiter} km/L</span>
          </span>
          <span>{vehicle.transmission}</span>
        </div>

        <div className="mt-4 flex-1 space-y-2 border-t border-border pt-3">
          {vehicle.withDriverDailyRate !== null && (
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-2 text-ink-secondary">
                <UserCheck className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                With driver
              </span>
              <span className="font-mono text-sm font-medium tabular-nums text-ink">
                {formatCurrency(vehicle.withDriverDailyRate, vehicle.currency)}/day
              </span>
            </div>
          )}
          {vehicle.selfDriveDailyRate !== null && (
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-2 text-ink-secondary">
                <KeyRound className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                Self-drive
              </span>
              <span className="font-mono text-sm font-medium tabular-nums text-ink">
                {formatCurrency(vehicle.selfDriveDailyRate, vehicle.currency)}/day
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
