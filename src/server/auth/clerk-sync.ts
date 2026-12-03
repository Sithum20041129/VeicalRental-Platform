import { clerkClient } from "@clerk/nextjs/server";
import type { Role } from "@prisma/client";
import { isClerkEnabled } from "./roles";

/**
 * Syncs a user's platform role to Clerk `publicMetadata.role` so that Clerk's
 * JWT access token (`sessionClaims`) always reflects ADMIN / DRIVER / CUSTOMER.
 */
export async function syncRoleToClerk(
  clerkId: string | null | undefined,
  role: Role
): Promise<void> {
  if (!clerkId || !isClerkEnabled()) return;
  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(clerkId, {
      publicMetadata: { role },
    });
  } catch (err) {
    console.warn("[Clerk] Failed to sync role to publicMetadata:", err);
  }
}

export async function deleteClerkUser(
  clerkId: string | null | undefined
): Promise<void> {
  if (!clerkId || !isClerkEnabled()) return;
  try {
    const client = await clerkClient();
    await client.users.deleteUser(clerkId);
  } catch (err) {
    console.warn("[Clerk] Failed to delete user from Clerk:", err);
  }
}
