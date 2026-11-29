import { cache } from "react";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionCookiePayload } from "./session";

export class AuthError extends Error {
  readonly code: "UNAUTHENTICATED" | "FORBIDDEN";
  constructor(code: "UNAUTHENTICATED" | "FORBIDDEN", message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  emailVerifiedAt: Date | null;
  mustChangePassword: boolean;
  licenseNumber: string | null;
  licensePhotoUrl: string | null;
  driverProfile: {
    id: string;
    isProfileComplete: boolean;
    onboardingStep: number;
    isRemoved: boolean;
  } | null;
}

/**
 * Always re-reads the user's current role from PostgreSQL (cached per request)
 * so role promotions/removals take effect immediately without stale JWT roles (§9.5).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const payload = await getSessionCookiePayload();
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      role: true,
      isActive: true,
      emailVerifiedAt: true,
      mustChangePassword: true,
      licenseNumber: true,
      licensePhotoUrl: true,
      driverProfile: {
        select: {
          id: true,
          isProfileComplete: true,
          onboardingStep: true,
          isRemoved: true,
        },
      },
    },
  });

  if (!user || !user.isActive) return null;
  return user;
});

export async function requireAuth(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("UNAUTHENTICATED", "Please log in to continue.");
  }
  return user;
}

export async function requireRole(...allowedRoles: Role[]): Promise<CurrentUser> {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    throw new AuthError(
      "FORBIDDEN",
      "You do not have permission to perform this action."
    );
  }
  return user;
}

export async function requirePageAuth(nextPath?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    const query = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${query}`);
  }
  return user;
}

export async function requirePageRole(
  allowedRoles: Role[],
  nextPath?: string
): Promise<CurrentUser> {
  const user = await requirePageAuth(nextPath);
  if (!allowedRoles.includes(user.role)) {
    redirect("/");
  }
  return user;
}
