import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getCurrentUser } from "@/server/auth/requireRole";
import {
  dashboardPathForRole,
  extractRoleFromSessionClaims,
  isClerkEnabled,
} from "@/server/auth/roles";

export const dynamic = "force-dynamic";

/**
 * Post-login landing route for Clerk and test accounts.
 * Reads the role directly from Clerk's JWT access token (`sessionClaims`)
 * and loads the relevant dashboard (Admin -> /admin, Driver -> /driver, Customer -> /account/bookings).
 */
export default async function AuthRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  // Ensure the relational profile is linked/synced and read fallback role if needed
  const user = await getCurrentUser();

  let role = user?.role ?? null;
  if (isClerkEnabled()) {
    try {
      const { userId, sessionClaims } = await auth();
      if (userId) {
        const tokenRole = extractRoleFromSessionClaims(sessionClaims);
        if (tokenRole) {
          role = tokenRole;
        }
      }
    } catch {
      // Fallback to resolved user role
    }
  }

  if (!role) {
    redirect("/login");
  }

  if (next && next.startsWith("/") && !next.startsWith("//")) {
    redirect(next);
  }

  redirect(dashboardPathForRole(role));
}
