import type { OfferedService, ServiceType } from "@prisma/client";
import {
  ALL_SERVICE_TYPES,
  PLATFORM_SERVICES,
  getVehicleServiceTypes,
} from "@/lib/services-catalog";

export type ServiceVehiclePolicy = Record<ServiceType, boolean>;

export const DEFAULT_SERVICE_VEHICLE_POLICY: ServiceVehiclePolicy = {
  WITH_DRIVER: false,
  WITHOUT_DRIVER: true,
  AIRPORT_TRANSFER: false,
  WEDDING_EVENT: false,
};

export interface SiblingVehicleServiceInfo {
  id: string;
  year: number;
  make: string;
  model: string;
  licensePlate: string;
  offeredService: OfferedService;
  serviceTypes?: ServiceType[];
}

export function offersServiceType(
  vehicle: { offeredService: OfferedService; serviceTypes?: ServiceType[] },
  type: ServiceType
): boolean {
  return getVehicleServiceTypes(vehicle).includes(type);
}

/**
 * Validates whether a driver's vehicle can offer `requested` services given the
 * admin-configured multi-vehicle policy and the driver's other vehicles.
 */
export function validateVehicleServicePolicy(
  requested: ServiceType[],
  policy: ServiceVehiclePolicy,
  otherVehicles: SiblingVehicleServiceInfo[]
): { ok: true } | { ok: false; conflictService: ServiceType; message: string } {
  if (requested.length === 0) {
    return {
      ok: false,
      conflictService: "WITH_DRIVER",
      message: "Select at least one service for this vehicle.",
    };
  }

  for (const type of ALL_SERVICE_TYPES) {
    if (!requested.includes(type)) continue;
    if (policy[type]) continue;

    const existing = otherVehicles.find((v) => offersServiceType(v, type));
    if (existing) {
      const label = PLATFORM_SERVICES[type].title;
      return {
        ok: false,
        conflictService: type,
        message: `${label} can only be enabled on one vehicle per driver (already active on ${existing.year} ${existing.make} ${existing.model} · ${existing.licensePlate}).`,
      };
    }
  }

  return { ok: true };
}
