import type { Role } from "@prisma/client";

/**
 * Seeded test account emails that remain allowed for one-click test sign-in
 * and automatic profile linking when signing in via Clerk.
 */
export const DEMO_TEST_ACCOUNTS = [
  {
    role: "CUSTOMER" as Role,
    label: "Customer",
    email: "nimali.customer@gmail.com",
  },
  {
    role: "DRIVER" as Role,
    label: "Driver",
    email: "kamal.driver@gmail.com",
  },
  {
    role: "ADMIN" as Role,
    label: "Admin",
    email: "admin@rideflow.com",
  },
] as const;

export const ALLOWED_DEMO_EMAILS = new Set<string>([
  "nimali.customer@gmail.com",
  "john.tourist@gmail.com",
  "kamal.driver@gmail.com",
  "sunil.van@gmail.com",
  "dinesh.compact@gmail.com",
  "asanka.suv@gmail.com",
  "anusha.luxury@gmail.com",
  "admin@rideflow.com",
]);

/**
 * Normalizes a role claim string from Clerk JWT access tokens or metadata
 * (accepts "ADMIN"/"admin", "DRIVER"/"driver", "CUSTOMER"/"customer").
 */
export function normalizeRole(raw: unknown): Role | null {
  if (typeof raw !== "string") return null;
  const upper = raw.trim().toUpperCase();
  if (upper === "ADMIN" || upper === "DRIVER" || upper === "CUSTOMER") {
    return upper;
  }
  return null;
}

/**
 * Reads the user's role from a Clerk JWT access token (`sessionClaims`).
 * Supports all standard Clerk session token claim layouts:
 * - `{ "role": "{{user.public_metadata.role}}" }`
 * - `{ "metadata": "{{user.public_metadata}}" }`
 * - `{ "publicMetadata": "{{user.public_metadata}}" }`
 */
export function extractRoleFromSessionClaims(
  sessionClaims: unknown
): Role | null {
  if (!sessionClaims || typeof sessionClaims !== "object") return null;
  const claims = sessionClaims as Record<string, unknown>;

  const direct = normalizeRole(claims.role);
  if (direct) return direct;

  if (claims.metadata && typeof claims.metadata === "object") {
    const metaRole = normalizeRole(
      (claims.metadata as Record<string, unknown>).role
    );
    if (metaRole) return metaRole;
  }

  if (claims.publicMetadata && typeof claims.publicMetadata === "object") {
    const pubRole = normalizeRole(
      (claims.publicMetadata as Record<string, unknown>).role
    );
    if (pubRole) return pubRole;
  }

  return null;
}

/**
 * Returns the default dashboard path for a given platform role.
 */
export function dashboardPathForRole(role: Role): string {
  if (role === "ADMIN") return "/admin";
  if (role === "DRIVER") return "/driver";
  return "/account/bookings";
}

export function isClerkEnabled(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_SECRET_KEY
  );
}
