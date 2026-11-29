import { Resend } from "resend";
import type { Prisma } from "@prisma/client";
import { env } from "@/lib/env";
import { log } from "@/lib/logger";
import type { DbClient } from "./settings";

export interface EmailMessage {
  to: string;
  subject: string;
  template: string;
  html: string;
  payload?: Record<string, unknown>;
}

const resend = env.EMAIL_API_KEY ? new Resend(env.EMAIL_API_KEY) : null;

export async function sendTransactionalEmail(
  db: DbClient,
  msg: EmailMessage
): Promise<void> {
  const emailLog = await db.emailLog.create({
    data: {
      to: msg.to,
      subject: msg.subject,
      template: msg.template,
      status: "PENDING",
      payload: (msg.payload ?? {}) as Prisma.InputJsonValue,
    },
  });

  if (!resend) {
    log("info", "Email logged (EMAIL_API_KEY not configured)", {
      to: msg.to,
      subject: msg.subject,
      template: msg.template,
      payload: msg.payload,
    });
    await db.emailLog.update({
      where: { id: emailLog.id },
      data: { status: "LOGGED_DEV", attempts: 1, sentAt: new Date() },
    });
    return;
  }

  try {
    await resend.emails.send({
      from: env.EMAIL_FROM,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
    });
    await db.emailLog.update({
      where: { id: emailLog.id },
      data: { status: "SENT", attempts: 1, sentAt: new Date() },
    });
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    log("error", "Failed to send email", { to: msg.to, error: errorMsg });
    await db.emailLog.update({
      where: { id: emailLog.id },
      data: { status: "FAILED", attempts: 1, error: errorMsg },
    });
  }
}

export function renderEmailHtml(params: {
  title: string;
  greeting: string;
  bodyLines: string[];
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const linesHtml = params.bodyLines
    .map((line) => `<p style="margin:0 0 12px;color:#334155;font-size:15px;line-height:1.6;">${line}</p>`)
    .join("");
  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:24px 0;"><a href="${params.ctaUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 24px;border-radius:10px;">${params.ctaLabel}</a></p>`
      : "";

  return `
  <!doctype html>
  <html>
    <body style="margin:0;padding:24px;background:#F8FAFC;font-family:Inter,Arial,sans-serif;">
      <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #E2E8F0;border-radius:14px;padding:32px;">
        <div style="font-size:20px;font-weight:700;color:#1E40AF;margin-bottom:16px;">RideFlow</div>
        <h1 style="margin:0 0 16px;font-size:22px;color:#0F172A;">${params.title}</h1>
        <p style="margin:0 0 12px;color:#0F172A;font-size:15px;">${params.greeting}</p>
        ${linesHtml}
        ${ctaHtml}
        <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0;" />
        <p style="margin:0;color:#64748B;font-size:12px;">RideFlow Vehicle Rental &amp; Driver Trips · Sri Lanka</p>
      </div>
    </body>
  </html>
  `;
}
