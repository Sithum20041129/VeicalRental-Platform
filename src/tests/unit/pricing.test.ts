import { describe, it, expect } from "vitest";
import {
  calculateTripPrice,
  calculateServicePrice,
  estimateRoadDistanceKm,
} from "@/server/services/pricing";

describe("calculateTripPrice", () => {
  const base = new Date("2026-12-01T08:00:00Z");

  it("charges minimum 1 hour for durations under 1 hour", () => {
    const end = new Date(base.getTime() + 25 * 60_000);
    const res = calculateTripPrice(base, end, "1500.00", "12000.00");
    expect(res.totalHours).toBe(1);
    expect(res.billableDays).toBe(0);
    expect(res.billableHours).toBe(1);
    expect(res.smartCapped).toBe(false);
    expect(res.totalPrice.toFixed(2)).toBe("1500.00");
  });

  it("charges exact 24 hours as 1 full day", () => {
    const end = new Date(base.getTime() + 24 * 3_600_000);
    const res = calculateTripPrice(base, end, "1500.00", "12000.00");
    expect(res.totalHours).toBe(24);
    expect(res.billableDays).toBe(1);
    expect(res.billableHours).toBe(0);
    expect(res.smartCapped).toBe(false);
    expect(res.totalPrice.toFixed(2)).toBe("12000.00");
  });

  it("does not apply smart cap at boundary when remHours * hourlyRate <= dailyRate", () => {
    // 8 * 1500 = 12000 == dailyRate -> keep 8 hours
    const end = new Date(base.getTime() + 8 * 3_600_000);
    const res = calculateTripPrice(base, end, "1500.00", "12000.00");
    expect(res.billableDays).toBe(0);
    expect(res.billableHours).toBe(8);
    expect(res.smartCapped).toBe(false);
    expect(res.totalPrice.toFixed(2)).toBe("12000.00");
  });

  it("applies smart cap when remHours * hourlyRate > dailyRate", () => {
    // 9 * 1500 = 13500 > 12000 -> capped to 1 day
    const end = new Date(base.getTime() + 9 * 3_600_000);
    const res = calculateTripPrice(base, end, "1500.00", "12000.00");
    expect(res.billableDays).toBe(1);
    expect(res.billableHours).toBe(0);
    expect(res.smartCapped).toBe(true);
    expect(res.totalPrice.toFixed(2)).toBe("12000.00");
  });

  it("handles multi-day + remainder hours with smart cap", () => {
    // 2 days + 10 hours: 10 * 2100 = 21000 > 16500 -> becomes 3 days
    const end = new Date(base.getTime() + 58 * 3_600_000);
    const res = calculateTripPrice(base, end, "2100.00", "16500.00");
    expect(res.billableDays).toBe(3);
    expect(res.billableHours).toBe(0);
    expect(res.smartCapped).toBe(true);
    expect(res.totalPrice.toFixed(2)).toBe("49500.00");
  });

  it("rounds fractional hour upward and keeps decimal half-up precision", () => {
    // 2h 10m -> ceil 3h
    const end = new Date(base.getTime() + (2 * 60 + 10) * 60_000);
    const res = calculateTripPrice(base, end, "333.33", "4000.00");
    expect(res.billableHours).toBe(3);
    expect(res.totalPrice.toFixed(2)).toBe("999.99");
  });
});

describe("estimateRoadDistanceKm", () => {
  it("computes road-adjusted Haversine distance between Colombo and Kandy", () => {
    const km = estimateRoadDistanceKm(
      { lat: 6.9271, lng: 79.8612 },
      { lat: 7.2906, lng: 80.6337 }
    );
    expect(km).toBeGreaterThanOrEqual(110);
    expect(km).toBeLessThanOrEqual(125);
  });

  it("enforces minimum 25 km for same-city or missing coordinates", () => {
    expect(
      estimateRoadDistanceKm(
        { lat: 6.9271, lng: 79.8612 },
        { lat: 6.9271, lng: 79.8612 }
      )
    ).toBe(25);
    expect(estimateRoadDistanceKm(null, null)).toBe(25);
  });
});

describe("calculateServicePrice", () => {
  const base = new Date("2026-12-01T08:00:00Z");

  it("prices AIRPORT_TRANSFER as base fee + road distance * per-km rate", () => {
    const end = new Date(base.getTime() + 3 * 3_600_000);
    const res = calculateServicePrice("AIRPORT_TRANSFER", {
      startTime: base,
      endTime: end,
      hourlyRate: "0.35", // per-km rate
      dailyRate: "18.00", // base fee
      distanceKm: 120,
    });
    // 18.00 + 120 * 0.35 = 18 + 42 = 60.00
    expect(res.distanceKm).toBe(120);
    expect(res.roadDistanceFee?.toFixed(2)).toBe("42.00");
    expect(res.totalPrice.toFixed(2)).toBe("60.00");
  });

  it("prices WEDDING_EVENT as flat 8-hour package when duration <= 8h", () => {
    const end = new Date(base.getTime() + 6 * 3_600_000);
    const res = calculateServicePrice("WEDDING_EVENT", {
      startTime: base,
      endTime: end,
      hourlyRate: "14.00",
      dailyRate: "95.00",
    });
    expect(res.billableDays).toBe(1);
    expect(res.billableHours).toBe(0);
    expect(res.totalPrice.toFixed(2)).toBe("95.00");
  });

  it("adds overtime hours beyond 8 hours for WEDDING_EVENT", () => {
    const end = new Date(base.getTime() + 11 * 3_600_000);
    const res = calculateServicePrice("WEDDING_EVENT", {
      startTime: base,
      endTime: end,
      hourlyRate: "14.00",
      dailyRate: "95.00",
    });
    // 95 + (11 - 8) * 14 = 95 + 42 = 137.00
    expect(res.billableHours).toBe(3);
    expect(res.totalPrice.toFixed(2)).toBe("137.00");
  });

  it("adds inter-city road distance surcharge above 100 km/day for WITH_DRIVER", () => {
    const end = new Date(base.getTime() + 24 * 3_600_000); // 1 day
    const res = calculateServicePrice("WITH_DRIVER", {
      startTime: base,
      endTime: end,
      hourlyRate: "7.00",
      dailyRate: "100.00",
      distanceKm: 200, // 100 km over 100 km allowance -> (100/250)*100 = 40.00
    });
    expect(res.roadDistanceFee?.toFixed(2)).toBe("40.00");
    expect(res.totalPrice.toFixed(2)).toBe("140.00");
  });

  it("does not add distance surcharge for WITHOUT_DRIVER (pure time-based)", () => {
    const end = new Date(base.getTime() + 24 * 3_600_000);
    const res = calculateServicePrice("WITHOUT_DRIVER", {
      startTime: base,
      endTime: end,
      hourlyRate: "5.00",
      dailyRate: "45.00",
      distanceKm: 300,
    });
    expect(res.totalPrice.toFixed(2)).toBe("45.00");
  });
});
