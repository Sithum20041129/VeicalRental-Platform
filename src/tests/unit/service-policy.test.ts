import { describe, it, expect } from "vitest";
import {
  DEFAULT_SERVICE_VEHICLE_POLICY,
  validateVehicleServicePolicy,
  type SiblingVehicleServiceInfo,
} from "@/server/services/service-policy";

const FIRST_VEHICLE_WITH_DRIVER: SiblingVehicleServiceInfo = {
  id: "veh-1",
  year: 2021,
  make: "Toyota",
  model: "Premio",
  licensePlate: "WP CAE-1029",
  offeredService: "WITH_DRIVER",
};

const SECOND_VEHICLE_SELF_DRIVE: SiblingVehicleServiceInfo = {
  id: "veh-2",
  year: 2020,
  make: "Suzuki",
  model: "Alto",
  licensePlate: "WP CBJ-4410",
  offeredService: "WITHOUT_DRIVER",
};

describe("validateVehicleServicePolicy", () => {
  it("blocks a second vehicle from offering a single-vehicle service (With driver)", () => {
    const res = validateVehicleServicePolicy(
      "WITH_DRIVER",
      DEFAULT_SERVICE_VEHICLE_POLICY,
      [FIRST_VEHICLE_WITH_DRIVER]
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.conflictService).toBe("WITH_DRIVER");
      expect(res.message).toContain("WP CAE-1029");
    }
  });

  it("blocks BOTH on a second vehicle when With driver is single-vehicle only", () => {
    const res = validateVehicleServicePolicy(
      "BOTH",
      DEFAULT_SERVICE_VEHICLE_POLICY,
      [FIRST_VEHICLE_WITH_DRIVER]
    );
    expect(res.ok).toBe(false);
  });

  it("allows additional vehicles to offer multi-vehicle services (Self-drive)", () => {
    const res = validateVehicleServicePolicy(
      "WITHOUT_DRIVER",
      DEFAULT_SERVICE_VEHICLE_POLICY,
      [FIRST_VEHICLE_WITH_DRIVER, SECOND_VEHICLE_SELF_DRIVE]
    );
    expect(res.ok).toBe(true);
  });

  it("allows editing the single vehicle that already holds With driver", () => {
    const res = validateVehicleServicePolicy(
      "BOTH",
      DEFAULT_SERVICE_VEHICLE_POLICY,
      [SECOND_VEHICLE_SELF_DRIVE]
    );
    expect(res.ok).toBe(true);
  });

  it("allows multiple vehicles for With driver when admin enables multi-vehicle", () => {
    const res = validateVehicleServicePolicy(
      "WITH_DRIVER",
      { WITH_DRIVER: true, WITHOUT_DRIVER: true },
      [FIRST_VEHICLE_WITH_DRIVER]
    );
    expect(res.ok).toBe(true);
  });

  it("blocks Self-drive on a second vehicle when admin restricts Self-drive to one vehicle", () => {
    const res = validateVehicleServicePolicy(
      "WITHOUT_DRIVER",
      { WITH_DRIVER: false, WITHOUT_DRIVER: false },
      [SECOND_VEHICLE_SELF_DRIVE]
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.conflictService).toBe("WITHOUT_DRIVER");
    }
  });
});
