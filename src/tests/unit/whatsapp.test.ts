import { describe, it, expect, vi, afterEach } from "vitest";
import {
  normalizeWhatsAppPhone,
  sendAdminSupportWhatsApp,
  sendDriverBookingWhatsApp,
} from "@/server/services/whatsapp";

describe("normalizeWhatsAppPhone", () => {
  it("converts local Sri Lanka numbers to 94 E.164 digits", () => {
    expect(normalizeWhatsAppPhone("0771234567")).toBe("94771234567");
    expect(normalizeWhatsAppPhone("077 123-4567")).toBe("94771234567");
  });

  it("strips plus signs, spaces, and 00 international prefixes", () => {
    expect(normalizeWhatsAppPhone("+94 77 123 4567")).toBe("94771234567");
    expect(normalizeWhatsAppPhone("00447911123456")).toBe("447911123456");
  });

  it("returns null for empty or invalid phone inputs", () => {
    expect(normalizeWhatsAppPhone("")).toBeNull();
    expect(normalizeWhatsAppPhone("123")).toBeNull();
    expect(normalizeWhatsAppPhone(null)).toBeNull();
  });
});

describe("WhatsApp Cloud API notifications", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.WHATSAPP_ACCESS_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.ADMIN_WHATSAPP_NUMBER;
    delete process.env.WHATSAPP_DRIVER_BOOKING_TEMPLATE;
  });

  it("skips gracefully in dev when WhatsApp keys are unset", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const res = await sendDriverBookingWhatsApp({
      driverPhone: "+94772345678",
      driverName: "Kamal Perera",
      bookingNumber: "BK-2026-0099",
      serviceType: "WITH_DRIVER",
      vehicleName: "2021 Toyota Premio",
      licensePlate: "WP CAE-1029",
      routeText: "Colombo to Kandy",
      whenText: "Dec 10 09:00 → Dec 12 17:00",
      customerName: "Nimali",
      customerPhone: "+94719876543",
      customerNote: "Airport pickup",
      priceText: "$186.00",
      tripUrl: "https://rideflow.lk/driver/trips/123",
    });

    expect(res.ok).toBe(true);
    expect(res.skipped).toBe(true);
    expect(infoSpy).toHaveBeenCalled();
  });

  it("posts formatted text payload to Meta Graph API for admin support chat", async () => {
    process.env.WHATSAPP_ACCESS_TOKEN = "test_token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "1234567890";
    process.env.ADMIN_WHATSAPP_NUMBER = "+94 77 123 4567";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messages: [{ id: "wamid.abc123" }] }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await sendAdminSupportWhatsApp({
      adminPhoneFallback: null,
      senderName: "John Miller",
      senderContact: "john@example.com",
      message: "Do you have a 7-seater SUV available in Galle?",
      pagePath: "/vehicles",
    });

    expect(res.ok).toBe(true);
    expect(res.messageId).toBe("wamid.abc123");
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/1234567890/messages");
    const parsed = JSON.parse(String(init.body));
    expect(parsed.to).toBe("94771234567");
    expect(parsed.type).toBe("text");
    expect(parsed.text.body).toContain("John Miller");
    expect(parsed.text.body).toContain("7-seater SUV");
  });
});
