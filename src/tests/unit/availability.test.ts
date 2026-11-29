import { describe, it, expect, vi } from "vitest";
import { runTripChecks, isServiceOffered } from "@/server/services/availability";

describe("isServiceOffered", () => {
  it("matches BOTH and exact service types", () => {
    expect(isServiceOffered("BOTH", "WITH_DRIVER")).toBe(true);
    expect(isServiceOffered("BOTH", "WITHOUT_DRIVER")).toBe(true);
    expect(isServiceOffered("WITH_DRIVER", "WITH_DRIVER")).toBe(true);
    expect(isServiceOffered("WITH_DRIVER", "WITHOUT_DRIVER")).toBe(false);
  });
});

describe("runTripChecks multi-failure reporting", () => {
  it("reports ALL simultaneous failures (service, cities, notice, overlap)", async () => {
    const now = new Date("2026-12-01T08:00:00Z");
    const startTime = new Date("2026-12-01T08:30:00Z"); // below 2h notice
    const endTime = new Date("2026-12-02T08:30:00Z");

    const mockDb = {
      setting: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      vehicle: {
        findUnique: vi.fn().mockResolvedValue({
          id: "veh-1",
          make: "Toyota",
          model: "HiAce",
          vehicleType: "VAN",
          offeredService: "WITH_DRIVER",
          isListed: true,
          driverProfile: {
            userId: "driver-user-1",
            isRemoved: false,
            isProfileComplete: true,
            homeCityId: "city-colombo",
            serviceCities: [
              { cityId: "city-colombo", city: { name: "Colombo" } },
            ],
          },
        }),
      },
      city: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce({ id: "city-kandy", name: "Kandy" })
          .mockResolvedValueOnce({ id: "city-galle", name: "Galle" }),
      },
      booking: {
        findMany: vi.fn().mockResolvedValue([
          {
            startTime: new Date("2026-12-01T06:00:00Z"),
            endTime: new Date("2026-12-01T12:00:00Z"),
            blockedUntil: new Date("2026-12-01T14:00:00Z"),
          },
        ]),
      },
      vehicleBlock: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      driverPricing: {
        findUnique: vi.fn().mockResolvedValue(null),
      },
      globalPricing: {
        findUnique: vi.fn().mockResolvedValue({
          hourlyRate: "2300.00",
          dailyRate: "18000.00",
        }),
      },
    };

    const result = await runTripChecks(
      mockDb as never,
      {
        vehicleId: "veh-1",
        serviceType: "WITHOUT_DRIVER",
        startCityId: "city-kandy",
        endCityId: "city-galle",
        startTime,
        endTime,
      },
      { now, currentUserId: "customer-1" }
    );

    expect(result.valid).toBe(false);
    const codes = result.failures.map((f) => f.code);
    expect(codes).toEqual([
      "SERVICE_TYPE_MISMATCH",
      "START_CITY_UNSUPPORTED",
      "END_CITY_UNSUPPORTED",
      "BELOW_MIN_NOTICE",
      "DATE_UNAVAILABLE",
    ]);
    expect(result.failures[1].message).toContain("Kandy");
    expect(result.failures[1].message).toContain("Colombo");
  });

  it("blocks driver from booking their own vehicle", async () => {
    const now = new Date("2026-12-01T08:00:00Z");
    const mockDb = {
      setting: { findMany: vi.fn().mockResolvedValue([]) },
      vehicle: {
        findUnique: vi.fn().mockResolvedValue({
          id: "veh-1",
          make: "Toyota",
          model: "Prius",
          vehicleType: "SEDAN",
          offeredService: "BOTH",
          isListed: true,
          driverProfile: {
            userId: "driver-user-1",
            isRemoved: false,
            isProfileComplete: true,
            homeCityId: "city-colombo",
            serviceCities: [
              { cityId: "city-colombo", city: { name: "Colombo" } },
            ],
          },
        }),
      },
      city: {
        findUnique: vi.fn().mockResolvedValue({ id: "city-colombo", name: "Colombo" }),
      },
      booking: { findMany: vi.fn().mockResolvedValue([]) },
      vehicleBlock: { findMany: vi.fn().mockResolvedValue([]) },
      driverPricing: { findUnique: vi.fn().mockResolvedValue(null) },
      globalPricing: {
        findUnique: vi.fn().mockResolvedValue({
          hourlyRate: "2100.00",
          dailyRate: "16500.00",
        }),
      },
    };

    const result = await runTripChecks(
      mockDb as never,
      {
        vehicleId: "veh-1",
        serviceType: "WITH_DRIVER",
        startCityId: "city-colombo",
        endCityId: "city-colombo",
        startTime: new Date("2026-12-01T12:00:00Z"),
        endTime: new Date("2026-12-02T12:00:00Z"),
      },
      { now, currentUserId: "driver-user-1" }
    );

    expect(result.valid).toBe(false);
    expect(result.failures.map((f) => f.code)).toContain("OWN_VEHICLE_BOOKING");
  });
});
