import Link from "next/link";
import {
  Users,
  Fuel,
  MapPin,
  UserCheck,
  KeyRound,
  Plane,
  Crown,
} from "lucide-react";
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

  const primaryPrice =
    vehicle.selfDriveDailyRate ??
    vehicle.withDriverDailyRate ??
    vehicle.weddingEventPackageRate ??
    vehicle.airportTransferBaseRate;

  const primaryUnit =
    vehicle.selfDriveDailyRate !== null || vehicle.withDriverDailyRate !== null
      ? "/ day"
      : vehicle.weddingEventPackageRate !== null
        ? "/ 8h pkg"
        : "base";

  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_10px_rgba(17,24,39,0.04)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand/70 hover:shadow-[0_12px_28px_rgba(17,24,39,0.09)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-raised">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={vehicle.coverPhoto}
          alt={`${vehicle.year} ${vehicle.make} ${vehicle.model} in ${vehicle.homeCityName}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone="amber">{formatVehicleType(vehicle.vehicleType)}</Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-base font-bold text-ink transition-colors group-hover:text-primary sm:text-lg">
          {vehicle.year} {vehicle.make} {vehicle.model}
        </h3>

        <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-secondary">
          <MapPin
            className="h-3.5 w-3.5 shrink-0 text-primary"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{vehicle.homeCityName}</span>
          {vehicle.operatingCityNames.length > 1 && (
            <span className="font-mono text-[11px] text-ink-muted">
              +{vehicle.operatingCityNames.length - 1} cities
            </span>
          )}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
            <span className="tabular-nums">{vehicle.seats} seats</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Fuel className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
            <span className="tabular-nums">{vehicle.kmPerLiter} km/L</span>
          </span>
          <span>{vehicle.transmission}</span>
        </div>

        {/* Enabled service rates */}
        <div className="mt-4 flex-1 space-y-1.5 border-t border-border pt-3">
          {vehicle.withDriverDailyRate !== null && (
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <UserCheck className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                With driver
              </span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                {formatCurrency(vehicle.withDriverDailyRate, vehicle.currency)}/day
              </span>
            </div>
          )}
          {vehicle.selfDriveDailyRate !== null && (
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <KeyRound className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                Self-drive
              </span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                {formatCurrency(vehicle.selfDriveDailyRate, vehicle.currency)}/day
              </span>
            </div>
          )}
          {vehicle.airportTransferBaseRate !== null && (
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <Plane className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                Airport transfer
              </span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                From {formatCurrency(vehicle.airportTransferBaseRate, vehicle.currency)}
              </span>
            </div>
          )}
          {vehicle.weddingEventPackageRate !== null && (
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <Crown className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                Wedding &amp; event
              </span>
              <span className="font-mono font-semibold tabular-nums text-ink">
                {formatCurrency(vehicle.weddingEventPackageRate, vehicle.currency)}/8h
              </span>
            </div>
          )}
        </div>

        {/* Highlighted starting price footer (DriveX style) */}
        {primaryPrice !== null && (
          <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
            <span className="text-xs font-medium text-ink-muted">Starting from</span>
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-lg font-bold tabular-nums text-primary">
                {formatCurrency(primaryPrice, vehicle.currency)}
              </span>
              <span className="text-xs text-ink-muted">{primaryUnit}</span>
            </div>
          </div>
        )}
      </div>
    </Link>
  );
}
