"use server";

import crypto from "crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  changePasswordSchema,
  updateLicenseSchema,
} from "@/validation/auth";
import {
  setSessionCookie,
  clearSessionCookie,
} from "@/server/auth/session";
import { requireAuth, AuthError } from "@/server/auth/requireRole";
import {
  sendTransactionalEmail,
  renderEmailHtml,
} from "@/server/services/email";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string; fields?: Record<string, string> };

async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

function sha256(val: string): string {
  return crypto.createHash("sha256").update(val).digest("hex");
}

function zodFields(err: import("zod").ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "form";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export async function registerAction(
  raw: unknown
): Promise<ActionResult<{ userId: string; devVerificationUrl?: string }>> {
  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Please check the highlighted fields.",
      fields: zodFields(parsed.error),
    };
  }

  const ip = await getClientIp();
  const rl = checkRateLimit(`register:${ip}:${parsed.data.email}`, 5, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: `Too many attempts. Please try again in ${rl.retryAfterSec} seconds.`,
    };
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (existing) {
    return {
      ok: false,
      code: "EMAIL_EXISTS",
      message: "An account with this email already exists.",
      fields: { email: "An account with this email already exists. Try logging in." },
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      passwordHash,
      role: "CUSTOMER",
    },
  });

  const rawToken = crypto.randomBytes(32).toString("hex");
  await prisma.emailVerificationToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + 24 * 3_600_000),
    },
  });

  const verifyUrl = `${env.NEXT_PUBLIC_SITE_URL}/verify-email?token=${rawToken}`;
  await sendTransactionalEmail(prisma, {
    to: user.email,
    subject: "Verify your RideFlow email",
    template: "verify-email",
    payload: { verifyUrl },
    html: renderEmailHtml({
      title: "Verify your email address",
      greeting: `Hi ${user.name},`,
      bodyLines: [
        "Welcome to RideFlow! Please verify your email address so you can confirm vehicle bookings.",
      ],
      ctaLabel: "Verify Email",
      ctaUrl: verifyUrl,
    }),
  });

  await setSessionCookie(user.id, user.role);

  return {
    ok: true,
    data: {
      userId: user.id,
      ...(env.EMAIL_API_KEY ? {} : { devVerificationUrl: verifyUrl }),
    },
  };
}

export async function loginAction(
  raw: unknown
): Promise<ActionResult<{ role: string; mustChangePassword: boolean }>> {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Please enter a valid email and password.",
      fields: zodFields(parsed.error),
    };
  }

  const ip = await getClientIp();
  const rl = checkRateLimit(`login:${ip}:${parsed.data.email}`, 5, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: `Too many login attempts. Try again in ${rl.retryAfterSec} seconds.`,
    };
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (!user || !user.isActive) {
    return {
      ok: false,
      code: "INVALID_CREDENTIALS",
      message: "Incorrect email or password.",
    };
  }

  const valid = user.passwordHash.startsWith("$2")
    ? await bcrypt.compare(parsed.data.password, user.passwordHash)
    : parsed.data.password === user.passwordHash;
  if (!valid) {
    return {
      ok: false,
      code: "INVALID_CREDENTIALS",
      message: "Incorrect email or password.",
    };
  }

  await setSessionCookie(user.id, user.role);
  return {
    ok: true,
    data: { role: user.role, mustChangePassword: user.mustChangePassword },
  };
}

export async function logoutAction(): Promise<ActionResult> {
  await clearSessionCookie();
  return { ok: true, data: undefined };
}

export async function verifyEmailAction(
  token: string
): Promise<ActionResult<{ verified: boolean }>> {
  if (!token) {
    return { ok: false, code: "INVALID_TOKEN", message: "Verification token is missing." };
  }
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: sha256(token) },
  });
  if (!record || record.expiresAt < new Date()) {
    return {
      ok: false,
      code: "EXPIRED_TOKEN",
      message: "This verification link has expired or is invalid.",
    };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: new Date() },
    }),
    prisma.emailVerificationToken.deleteMany({
      where: { userId: record.userId },
    }),
  ]);

  return { ok: true, data: { verified: true } };
}

export async function resendVerificationAction(): Promise<
  ActionResult<{ devVerificationUrl?: string }>
> {
  try {
    const user = await requireAuth();
    if (user.emailVerifiedAt) {
      return { ok: true, data: {} };
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(rawToken),
        expiresAt: new Date(Date.now() + 24 * 3_600_000),
      },
    });

    const verifyUrl = `${env.NEXT_PUBLIC_SITE_URL}/verify-email?token=${rawToken}`;
    await sendTransactionalEmail(prisma, {
      to: user.email,
      subject: "Verify your RideFlow email",
      template: "verify-email",
      payload: { verifyUrl },
      html: renderEmailHtml({
        title: "Verify your email address",
        greeting: `Hi ${user.name},`,
        bodyLines: ["Click below to verify your email address on RideFlow."],
        ctaLabel: "Verify Email",
        ctaUrl: verifyUrl,
      }),
    });

    return {
      ok: true,
      data: env.EMAIL_API_KEY ? {} : { devVerificationUrl: verifyUrl },
    };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not send verification email." };
  }
}

export async function requestPasswordResetAction(
  raw: unknown
): Promise<ActionResult<{ devResetUrl?: string }>> {
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Please enter a valid email address.",
      fields: zodFields(parsed.error),
    };
  }

  const ip = await getClientIp();
  const rl = checkRateLimit(`reset:${ip}:${parsed.data.email}`, 5, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: `Too many requests. Try again in ${rl.retryAfterSec} seconds.`,
    };
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (!user || !user.isActive) {
    // Do not leak email existence
    return { ok: true, data: {} };
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(rawToken),
      expiresAt: new Date(Date.now() + 3_600_000), // 1 hour
    },
  });

  const resetUrl = `${env.NEXT_PUBLIC_SITE_URL}/reset-password?token=${rawToken}`;
  await sendTransactionalEmail(prisma, {
    to: user.email,
    subject: "Reset your RideFlow password",
    template: "password-reset",
    payload: { resetUrl },
    html: renderEmailHtml({
      title: "Reset your password",
      greeting: `Hi ${user.name},`,
      bodyLines: [
        "We received a request to reset your RideFlow password. This link expires in 1 hour.",
      ],
      ctaLabel: "Reset Password",
      ctaUrl: resetUrl,
    }),
  });

  return {
    ok: true,
    data: env.EMAIL_API_KEY ? {} : { devResetUrl: resetUrl },
  };
}

export async function resetPasswordAction(raw: unknown): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Please check your new password.",
      fields: zodFields(parsed.error),
    };
  }

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: sha256(parsed.data.token) },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return {
      ok: false,
      code: "INVALID_TOKEN",
      message: "This password reset link is invalid or has expired.",
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, mustChangePassword: false },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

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

export async function changePasswordAction(raw: unknown): Promise<ActionResult> {
  try {
    const current = await requireAuth();
    const parsed = changePasswordSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your password inputs.",
        fields: zodFields(parsed.error),
      };
    }

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: current.id },
    });
    const ok = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!ok) {
      return {
        ok: false,
        code: "WRONG_PASSWORD",
        message: "Current password is incorrect.",
        fields: { currentPassword: "Current password is incorrect." },
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, mustChangePassword: false },
    });

    revalidatePath("/account");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not change password." };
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
        name: "Deleted User",
        email: `deleted_${user.id}@anonymized.local`,
        phone: null,
        licenseNumber: null,
        licensePhotoUrl: null,
      },
    });
    await clearSessionCookie();
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not delete account." };
  }
}
