import type { OfferedService, ServiceType } from "@prisma/client";

export interface ServiceVehiclePolicy {
  WITH_DRIVER: boolean;
  WITHOUT_DRIVER: boolean;
}

export const DEFAULT_SERVICE_VEHICLE_POLICY: ServiceVehiclePolicy = {
  WITH_DRIVER: false,
  WITHOUT_DRIVER: true,
};

export interface SiblingVehicleServiceInfo {
  id: string;
  year: number;
  make: string;
  model: string;
  licensePlate: string;
  offeredService: OfferedService;
}

export function offersServiceType(
  offered: OfferedService,
  type: ServiceType
): boolean {
  return offered === "BOTH" || offered === type;
}

/**
 * Validates whether a driver's vehicle can offer `requested` services given the
 * admin-configured multi-vehicle policy and the driver's other vehicles.
 */
export function validateVehicleServicePolicy(
  requested: OfferedService,
  policy: ServiceVehiclePolicy,
  otherVehicles: SiblingVehicleServiceInfo[]
): { ok: true } | { ok: false; conflictService: ServiceType; message: string } {
  const checks: Array<{ type: ServiceType; label: string }> = [
    { type: "WITH_DRIVER", label: "With driver" },
    { type: "WITHOUT_DRIVER", label: "Self-drive" },
  ];

  for (const { type, label } of checks) {
    if (!offersServiceType(requested, type)) continue;
    if (policy[type]) continue;

    const existing = otherVehicles.find((v) =>
      offersServiceType(v.offeredService, type)
    );
    if (existing) {
      return {
        ok: false,
        conflictService: type,
        message: `${label} can only be enabled on one vehicle per driver (already active on ${existing.year} ${existing.make} ${existing.model} · ${existing.licensePlate}).`,
      };
    }
  }

  return { ok: true };
}
