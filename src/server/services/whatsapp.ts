import type { ServiceType } from "@prisma/client";
import { env } from "@/lib/env";
import { formatServiceTypeLabel } from "@/lib/services-catalog";

export interface WhatsAppSendResult {
  ok: boolean;
  skipped?: boolean;
  messageId?: string;
  error?: string;
}

/**
 * Normalizes a phone number into Meta WhatsApp Cloud API E.164 digits-only format
 * (no leading '+', spaces, or dashes). Converts local Sri Lanka '0XXXXXXXXX'
 * numbers to '94XXXXXXXXX'.
 */
export function normalizeWhatsAppPhone(
  raw: string | null | undefined,
  defaultCountryCode = "94"
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 10) {
    digits = `${defaultCountryCode}${digits.slice(1)}`;
  }

  if (digits.length < 8 || digits.length > 15) {
    return null;
  }

  return digits;
}

export async function sendWhatsAppMessage(params: {
  to: string | null | undefined;
  body: string;
  template?: {
    name: string;
    languageCode?: string;
    bodyParams: string[];
  };
}): Promise<WhatsAppSendResult> {
  const recipient = normalizeWhatsAppPhone(params.to);
  if (!recipient) {
    console.warn("[WhatsApp] Skipping send: missing or invalid recipient phone.");
    return {
      ok: false,
      skipped: true,
      error: "Recipient phone number is missing or invalid.",
    };
  }

  const accessToken =
    process.env.WHATSAPP_ACCESS_TOKEN || env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId =
    process.env.WHATSAPP_PHONE_NUMBER_ID || env.WHATSAPP_PHONE_NUMBER_ID;
  const apiVersion =
    process.env.WHATSAPP_API_VERSION || env.WHATSAPP_API_VERSION || "v21.0";

  if (!accessToken || !phoneNumberId) {
    console.info("[WhatsApp][dev-log] Message not sent (keys unset):", {
      to: recipient,
      template: params.template?.name ?? null,
      body: params.body,
    });
    return { ok: true, skipped: true };
  }

  const endpoint = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`;

  const payload = params.template?.name
    ? {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipient,
        type: "template",
        template: {
          name: params.template.name,
          language: { code: params.template.languageCode ?? "en" },
          components: [
            {
              type: "body",
              parameters: params.template.bodyParams.map((text) => ({
                type: "text",
                text: text.slice(0, 1024),
              })),
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipient,
        type: "text",
        text: {
          preview_url: false,
          body: params.body.slice(0, 4096),
        },
      };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => null)) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    } | null;

    if (!res.ok) {
      const errMsg =
        data?.error?.message ?? `WhatsApp API error (HTTP ${res.status})`;
      console.error("[WhatsApp] Failed to send message:", errMsg);
      return { ok: false, error: errMsg };
    }

    return {
      ok: true,
      messageId: data?.messages?.[0]?.id,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : "Network error";
    console.error("[WhatsApp] Request failed:", errMsg);
    return { ok: false, error: errMsg };
  }
}

export async function sendDriverBookingWhatsApp(params: {
  driverPhone: string | null | undefined;
  driverName: string;
  bookingNumber: string;
  serviceType: ServiceType;
  vehicleName: string;
  licensePlate: string;
  routeText: string;
  whenText: string;
  customerName: string;
  customerPhone: string | null | undefined;
  customerNote: string | null | undefined;
  priceText: string;
  tripUrl: string;
}): Promise<WhatsAppSendResult> {
  const serviceLabel = formatServiceTypeLabel(params.serviceType);
  const lines = [
    `🚗 *New RideFlow Booking (${params.bookingNumber})*`,
    `Hi ${params.driverName}, you have a new confirmed trip:`,
    ``,
    `• *Service:* ${serviceLabel}`,
    `• *Vehicle:* ${params.vehicleName} (${params.licensePlate})`,
    `• *Route:* ${params.routeText}`,
    `• *Schedule:* ${params.whenText}`,
    `• *Customer:* ${params.customerName}${params.customerPhone ? ` (${params.customerPhone})` : ""}`,
    `• *Total (Pay at pickup):* ${params.priceText}`,
    ...(params.customerNote ? [`• *Note:* ${params.customerNote}`] : []),
    ``,
    `Manage trip: ${params.tripUrl}`,
  ];

  const templateName =
    process.env.WHATSAPP_DRIVER_BOOKING_TEMPLATE ||
    env.WHATSAPP_DRIVER_BOOKING_TEMPLATE;

  return sendWhatsAppMessage({
    to: params.driverPhone,
    body: lines.join("\n"),
    template: templateName
      ? {
          name: templateName,
          bodyParams: [
            params.driverName,
            params.bookingNumber,
            serviceLabel,
            params.routeText,
            params.whenText,
            params.priceText,
          ],
        }
      : undefined,
  });
}

export async function sendAdminSupportWhatsApp(params: {
  adminPhoneFallback: string | null | undefined;
  senderName: string;
  senderContact: string;
  message: string;
  pagePath?: string;
}): Promise<WhatsAppSendResult> {
  const adminPhone =
    process.env.ADMIN_WHATSAPP_NUMBER ||
    env.ADMIN_WHATSAPP_NUMBER ||
    params.adminPhoneFallback;

  const lines = [
    `💬 *New RideFlow Customer Support Message*`,
    `• *From:* ${params.senderName}`,
    `• *Contact:* ${params.senderContact}`,
    ...(params.pagePath ? [`• *Page:* ${params.pagePath}`] : []),
    ``,
    params.message,
  ];

  const templateName =
    process.env.WHATSAPP_ADMIN_CHAT_TEMPLATE || env.WHATSAPP_ADMIN_CHAT_TEMPLATE;

  return sendWhatsAppMessage({
    to: adminPhone,
    body: lines.join("\n"),
    template: templateName
      ? {
          name: templateName,
          bodyParams: [
            params.senderName,
            params.senderContact,
            params.message,
          ],
        }
      : undefined,
  });
}
