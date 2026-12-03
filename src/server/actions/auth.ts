"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  updateProfileSchema,
  updateLicenseSchema,
} from "@/validation/auth";
import {
  setSessionCookie,
  clearSessionCookie,
} from "@/server/auth/session";
import { requireAuth, AuthError } from "@/server/auth/requireRole";
import { ALLOWED_DEMO_EMAILS } from "@/server/auth/roles";
import { deleteClerkUser } from "@/server/auth/clerk-sync";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string; fields?: Record<string, string> };

function zodFields(err: import("zod").ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

/**
 * One-click authentication strictly for seeded test accounts
 * (Customer / Driver / Admin) alongside Clerk authentication.
 */
export async function demoLoginAction(
  rawEmail: string
): Promise<ActionResult<{ role: string }>> {
  const email = rawEmail.trim().toLowerCase();
  if (!ALLOWED_DEMO_EMAILS.has(email)) {
    return {
      ok: false,
      code: "FORBIDDEN",
      message: "Please sign in with Clerk.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.isActive) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message: "Seeded test account was not found in the database.",
    };
  }

  await setSessionCookie(user.id, user.role);
  return {
    ok: true,
    data: { role: user.role },
  };
}

export async function logoutAction(): Promise<ActionResult> {
  await clearSessionCookie();
  return { ok: true, data: undefined };
}

export async function updateProfileAction(raw: unknown): Promise<ActionResult> {
  try {
    const user = await requireAuth();
    const parsed = updateProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your profile details.",
        fields: zodFields(parsed.error),
      };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone || null,
      },
    });
    revalidatePath("/account");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not update profile." };
  }
}

export async function updateLicenseAction(raw: unknown): Promise<ActionResult> {
  try {
    const user = await requireAuth();
    const parsed = updateLicenseSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please enter your licence number and upload a photo.",
        fields: zodFields(parsed.error),
      };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        licenseNumber: parsed.data.licenseNumber,
        licensePhotoUrl: parsed.data.licensePhotoUrl,
      },
    });

    revalidatePath("/account");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save driving licence." };
  }
}

export async function deleteMyAccountAction(): Promise<ActionResult> {
  try {
    const user = await requireAuth();
    if (user.role === "ADMIN") {
      return {
        ok: false,
        code: "FORBIDDEN",
        message: "Admin accounts cannot be deleted from profile settings.",
      };
    }

    // Anonymize PII while retaining booking financial history (§11)
    await prisma.user.update({
      where: { id: user.id },
      data: {
        isActive: false,
        clerkId: null,
        name: "Deleted User",
        email: `deleted_${user.id}@anonymized.local`,
        phone: null,
        licenseNumber: null,
        licensePhotoUrl: null,
      },
    });
    await deleteClerkUser(user.clerkId);
    await clearSessionCookie();
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not delete account." };
  }
}
