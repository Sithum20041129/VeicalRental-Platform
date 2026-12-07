import { cache } from "react";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionCookiePayload } from "./session";
import {
  ALLOWED_DEMO_EMAILS,
  dashboardPathForRole,
  extractRoleFromSessionClaims,
  isClerkEnabled,
  normalizeRole,
} from "./roles";
import { syncRoleToClerk } from "./clerk-sync";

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
  clerkId: string | null;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  emailVerifiedAt: Date | null;
  mustChangePassword: boolean;
  licenseNumber: string | null;
  licensePhotoUrl: string | null;
  photoUrl?: string | null;
  isDemoSession?: boolean;
  driverProfile: {
    id: string;
    photoUrl: string | null;
    isProfileComplete: boolean;
    onboardingStep: number;
    isRemoved: boolean;
  } | null;
}

const USER_SELECT = {
  id: true,
  clerkId: true,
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
      photoUrl: true,
      isProfileComplete: true,
      onboardingStep: true,
      isRemoved: true,
    },
  },
} as const;

async function ensureDriverProfile(userId: string) {
  await prisma.driverProfile.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      onboardingStep: 1,
      isProfileComplete: false,
    },
  });
}

async function resolveClerkUser(): Promise<CurrentUser | null> {
  if (!isClerkEnabled()) return null;

  let clerkUserId: string | null = null;
  let sessionClaims: unknown = null;

  try {
    const authState = await auth();
    clerkUserId = authState.userId;
    sessionClaims = authState.sessionClaims;
  } catch {
    return null;
  }

  if (!clerkUserId) return null;

  try {
    const tokenRole = extractRoleFromSessionClaims(sessionClaims);

    let dbUser = await prisma.user.findUnique({
      where: { clerkId: clerkUserId },
      select: USER_SELECT,
    });

    if (!dbUser) {
      const clerkProfile = await currentUser();
      if (!clerkProfile) return null;

      const primaryEmail =
        clerkProfile.emailAddresses.find(
          (e) => e.id === clerkProfile.primaryEmailAddressId
        )?.emailAddress ??
        clerkProfile.emailAddresses[0]?.emailAddress ??
        "";
      const normalizedEmail = primaryEmail.trim().toLowerCase();
      if (!normalizedEmail) return null;

      const fullName =
        [clerkProfile.firstName, clerkProfile.lastName]
          .filter(Boolean)
          .join(" ")
          .trim() ||
        clerkProfile.username ||
        normalizedEmail.split("@")[0];

      const phone =
        clerkProfile.phoneNumbers.find(
          (p) => p.id === clerkProfile.primaryPhoneNumberId
        )?.phoneNumber ?? null;

      const metadataRole =
        tokenRole ??
        normalizeRole(
          (clerkProfile.publicMetadata as { role?: unknown } | undefined)?.role
        );

      // Link automatically if a seeded/existing user already has this email
      const existingByEmail = await prisma.user.findFirst({
        where: { email: { equals: normalizedEmail, mode: "insensitive" } },
        select: USER_SELECT,
      });

      if (existingByEmail) {
        const effectiveRole = metadataRole ?? existingByEmail.role;
        dbUser = await prisma.user.update({
          where: { id: existingByEmail.id },
          data: {
            clerkId: clerkUserId,
            role: effectiveRole,
            emailVerifiedAt: existingByEmail.emailVerifiedAt ?? new Date(),
          },
          select: USER_SELECT,
        });

        // Push existing role to Clerk publicMetadata if it wasn't set yet
        if (!metadataRole) {
          await syncRoleToClerk(clerkUserId, effectiveRole);
        }
      } else {
        const assignedRole: Role = metadataRole ?? "CUSTOMER";
        try {
          dbUser = await prisma.user.create({
            data: {
              clerkId: clerkUserId,
              email: normalizedEmail,
              name: fullName,
              phone,
              passwordHash: "",
              role: assignedRole,
              emailVerifiedAt: new Date(),
              isActive: true,
            },
            select: USER_SELECT,
          });
        } catch (createErr: unknown) {
          // Handle concurrent first-login race condition (e.g. parallel RSC requests after Google OAuth)
          const code = (createErr as { code?: string })?.code;
          if (code === "P2002") {
            dbUser =
              (await prisma.user.findUnique({
                where: { clerkId: clerkUserId },
                select: USER_SELECT,
              })) ??
              (await prisma.user.findFirst({
                where: {
                  email: { equals: normalizedEmail, mode: "insensitive" },
                },
                select: USER_SELECT,
              }));
            if (dbUser && !dbUser.clerkId) {
              dbUser = await prisma.user.update({
                where: { id: dbUser.id },
                data: { clerkId: clerkUserId },
                select: USER_SELECT,
              });
            }
          } else {
            throw createErr;
          }
        }

        if (dbUser && !metadataRole) {
          await syncRoleToClerk(clerkUserId, dbUser.role);
        }
      }

      if (dbUser && dbUser.role === "DRIVER" && !dbUser.driverProfile) {
        await ensureDriverProfile(dbUser.id);
        dbUser = await prisma.user.findUnique({
          where: { id: dbUser.id },
          select: USER_SELECT,
        });
      }

      if (!dbUser || !dbUser.isActive) return null;
      return {
        ...dbUser,
        photoUrl: clerkProfile.imageUrl ?? null,
        isDemoSession: false,
      };
    }

    if (!dbUser.isActive) return null;

    // Keep relational role aligned if updated directly in Clerk JWT access token
    if (tokenRole && tokenRole !== dbUser.role) {
      dbUser = await prisma.user.update({
        where: { id: dbUser.id },
        data: { role: tokenRole },
        select: USER_SELECT,
      });

      if (tokenRole === "DRIVER" && !dbUser.driverProfile) {
        await ensureDriverProfile(dbUser.id);
        dbUser = await prisma.user.findUnique({
          where: { id: dbUser.id },
          select: USER_SELECT,
        });
        if (!dbUser) return null;
      }
    }

    return {
      ...dbUser,
      isDemoSession: false,
    };
  } catch (err) {
    console.error("[Auth] resolveClerkUser failed:", err);
    return null;
  }
}

/**
 * Resolves the authenticated user from Clerk (with JWT role claim) first,
 * falling back to the signed Demo/Test Account session cookie for seeded test accounts.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const clerkUser = await resolveClerkUser();
  if (clerkUser) return clerkUser;

  const payload = await getSessionCookiePayload();
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: USER_SELECT,
  });

  if (!user || !user.isActive) return null;
  if (!ALLOWED_DEMO_EMAILS.has(user.email.toLowerCase())) return null;

  return {
    ...user,
    isDemoSession: true,
  };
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
    redirect(dashboardPathForRole(user.role));
  }
  return user;
}
