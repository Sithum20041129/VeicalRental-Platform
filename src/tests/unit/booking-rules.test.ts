import { describe, it, expect } from "vitest";
import {
  canTransitionBooking,
  isWithinCustomerCancellationWindow,
} from "@/server/services/booking";
import { generateVehicleSlug } from "@/lib/slug";

describe("Booking state machine & cancellation rules", () => {
  it("allows valid lifecycle transitions per role", () => {
    expect(canTransitionBooking("CONFIRMED", "IN_PROGRESS", "DRIVER")).toBe(true);
    expect(canTransitionBooking("IN_PROGRESS", "COMPLETED", "DRIVER")).toBe(true);
    expect(canTransitionBooking("CONFIRMED", "CANCELLED", "CUSTOMER")).toBe(true);
    expect(canTransitionBooking("CONFIRMED", "CANCELLED", "ADMIN")).toBe(true);
    expect(canTransitionBooking("IN_PROGRESS", "CANCELLED", "ADMIN")).toBe(true);
  });

  it("forbids driver cancellation or invalid backward transitions", () => {
    expect(canTransitionBooking("CONFIRMED", "CANCELLED", "DRIVER")).toBe(false);
    expect(canTransitionBooking("IN_PROGRESS", "CANCELLED", "DRIVER")).toBe(false);
    expect(canTransitionBooking("COMPLETED", "IN_PROGRESS", "DRIVER")).toBe(false);
    expect(canTransitionBooking("COMPLETED", "CANCELLED", "ADMIN")).toBe(false);
    expect(canTransitionBooking("CANCELLED", "CONFIRMED", "ADMIN")).toBe(false);
  });

  it("enforces customer cancellation window boundary", () => {
    const start = new Date("2026-12-10T10:00:00Z");
    const exactCutoff = new Date("2026-12-09T10:00:00Z");
    const oneMinuteLate = new Date("2026-12-09T10:01:00Z");

    expect(isWithinCustomerCancellationWindow(start, exactCutoff, 24)).toBe(true);
    expect(isWithinCustomerCancellationWindow(start, oneMinuteLate, 24)).toBe(
      false
    );
  });

  it("generates lowercase hyphenated vehicle slugs", () => {
    const slug = generateVehicleSlug({
      year: 2023,
      make: "Mercedes-Benz",
      model: "E200 AMG",
      city: "Nuwara Eliya",
      shortId: "abc123",
    });
    expect(slug).toBe("2023-mercedes-benz-e200-amg-nuwara-eliya-abc123");
  });
});
