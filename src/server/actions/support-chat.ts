"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";
import { getCurrentUser } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { sendAdminSupportWhatsApp } from "@/server/services/whatsapp";

const supportChatSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter a message.")
    .max(1000, "Message must be 1000 characters or fewer."),
  senderName: z.string().trim().max(80).optional(),
  senderContact: z.string().trim().max(120).optional(),
  pagePath: z.string().trim().max(200).optional(),
});

export async function sendSupportChatMessageAction(raw: unknown): Promise<
  | { ok: true; data: { sentAt: string } }
  | { ok: false; message: string }
> {
  const parsed = supportChatSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Please enter a valid message.",
    };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`support-chat:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      message: `Too many messages. Please wait ${rl.retryAfterSec} seconds.`,
    };
  }

  const [user, settings] = await Promise.all([
    getCurrentUser(),
    getSettings(prisma),
  ]);

  const senderName =
    user?.name || parsed.data.senderName?.trim() || "Website Visitor";
  const senderContact =
    parsed.data.senderContact?.trim() ||
    [user?.phone, user?.email].filter(Boolean).join(" / ") ||
    "Not provided";

  const result = await sendAdminSupportWhatsApp({
    adminPhoneFallback: settings.contactPhone,
    senderName,
    senderContact,
    message: parsed.data.message,
    pagePath: parsed.data.pagePath,
  });

  if (!result.ok) {
    return {
      ok: false,
      message:
        "Could not deliver your message right now. Please try again shortly.",
    };
  }

  return {
    ok: true,
    data: { sentAt: new Date().toISOString() },
  };
}
