import { describe, it, expect } from "vitest";
import { calculateTripPrice } from "@/server/services/pricing";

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
