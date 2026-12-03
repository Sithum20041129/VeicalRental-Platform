import { describe, it, expect } from "vitest";
import {
  dashboardPathForRole,
  extractRoleFromSessionClaims,
  normalizeRole,
} from "@/server/auth/roles";

describe("Clerk JWT role extraction & dashboard routing", () => {
  it("normalizes role values case-insensitively", () => {
    expect(normalizeRole("admin")).toBe("ADMIN");
    expect(normalizeRole("DRIVER")).toBe("DRIVER");
    expect(normalizeRole(" Customer ")).toBe("CUSTOMER");
    expect(normalizeRole("unknown")).toBeNull();
    expect(normalizeRole(null)).toBeNull();
  });

  it("extracts role from top-level claim, metadata.role, or publicMetadata.role", () => {
    expect(extractRoleFromSessionClaims({ role: "admin" })).toBe("ADMIN");
    expect(
      extractRoleFromSessionClaims({ metadata: { role: "driver" } })
    ).toBe("DRIVER");
    expect(
      extractRoleFromSessionClaims({ publicMetadata: { role: "CUSTOMER" } })
    ).toBe("CUSTOMER");
    expect(extractRoleFromSessionClaims({})).toBeNull();
  });

  it("maps each role to its dedicated dashboard path", () => {
    expect(dashboardPathForRole("ADMIN")).toBe("/admin");
    expect(dashboardPathForRole("DRIVER")).toBe("/driver");
    expect(dashboardPathForRole("CUSTOMER")).toBe("/account/bookings");
  });
});
