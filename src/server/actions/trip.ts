"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { fromZonedTime } from "date-fns-tz";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { checkRateLimit } from "@/lib/rate-limit";
import { formatCurrency } from "@/lib/money";
import { formatBusinessDateTime } from "@/lib/time";
import {
  tripCheckSchema,
  createBookingSchema,
  cancelBookingSchema,
} from "@/validation/trip";
import { getCurrentUser, requireAuth, AuthError } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { runTripChecks, type TripFailure } from "@/server/services/availability";
import {
  getRecommendations,
  type RecommendedVehicle,
} from "@/server/services/recommend";
import {
  createBooking,
  cancelBookingByCustomer,
  BookingConflictError,
  BookingRejectedError,
  BookingRuleError,
} from "@/server/services/booking";
import { sendTransactionalEmail, renderEmailHtml } from "@/server/services/email";
import { sendDriverBookingWhatsApp } from "@/server/services/whatsapp";

export interface SerializedPriceQuote {
  totalHours: number;
  billableDays: number;
  billableHours: number;
  appliedDailyRate: number;
  appliedHourlyRate: number;
  totalPrice: number;
  smartCapped: boolean;
  rateSource: "DRIVER" | "GLOBAL";
  currency: string;
  distanceKm?: number;
  roadDistanceFee?: number;
  formulaNote?: string;
}

export interface TripCheckResponse {
  valid: boolean;
  failures: TripFailure[];
  pricing: SerializedPriceQuote | null;
  nearestFreeWindow: { startTime: string; endTime: string } | null;
  recommendations: RecommendedVehicle[];
  totalMatching: number;
}

function parseTripTime(raw: string, timezone: string): Date {
  // Accept ISO strings (with Z/offset) or YYYY-MM-DDTHH:mm in business timezone
  if (/Z$|[+-]\d{2}:\d{2}$/.test(raw)) {
    return new Date(raw);
  }
  return fromZonedTime(raw, timezone);
}

export async function checkTripAction(
  raw: unknown
): Promise<
  | { ok: true; data: TripCheckResponse }
  | { ok: false; code: string; message: string }
> {
  const parsed = tripCheckSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Please complete all trip fields.",
    };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = checkRateLimit(`trip-check:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: `Too many trip checks. Please wait ${rl.retryAfterSec} seconds.`,
    };
  }

  const settings = await getSettings(prisma);
  const startTime = parseTripTime(parsed.data.startTime, settings.timezone);
  const endTime = parseTripTime(parsed.data.endTime, settings.timezone);

  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    return {
      ok: false,
      code: "INVALID_DATE",
      message: "Please select valid pickup and return dates.",
    };
  }

  const currentUser = await getCurrentUser();
  const result = await runTripChecks(
    prisma,
    {
      vehicleId: parsed.data.vehicleId,
      serviceType: parsed.data.serviceType,
      startCityId: parsed.data.startCityId,
      endCityId: parsed.data.endCityId,
      startTime,
      endTime,
    },
    { currentUserId: currentUser?.id }
  );

  let recommendations: RecommendedVehicle[] = [];
  let totalMatching = 0;

  if (!result.valid) {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: parsed.data.vehicleId },
      select: { vehicleType: true },
    });
    if (vehicle) {
      const rec = await getRecommendations(prisma, {
        excludeVehicleId: parsed.data.vehicleId,
        originalVehicleType: vehicle.vehicleType,
        serviceType: parsed.data.serviceType,
        startCityId: parsed.data.startCityId,
        endCityId: parsed.data.endCityId,
        startTime,
        endTime,
        currentUserId: currentUser?.id,
        limit: 6,
      });
      recommendations = rec.items;
      totalMatching = rec.totalMatching;
    }
  }

  return {
    ok: true,
    data: {
      valid: result.valid,
      failures: result.failures,
      nearestFreeWindow: result.nearestFreeWindow,
      pricing: result.pricing
        ? {
            totalHours: result.pricing.totalHours,
            billableDays: result.pricing.billableDays,
            billableHours: result.pricing.billableHours,
            appliedDailyRate: Number(result.pricing.appliedDailyRate.toFixed(2)),
            appliedHourlyRate: Number(result.pricing.appliedHourlyRate.toFixed(2)),
            totalPrice: Number(result.pricing.totalPrice.toFixed(2)),
            smartCapped: result.pricing.smartCapped,
            rateSource: result.pricing.rateSource,
            currency: result.pricing.currency,
            distanceKm: result.pricing.distanceKm,
            roadDistanceFee: result.pricing.roadDistanceFee
              ? Number(result.pricing.roadDistanceFee.toFixed(2))
              : undefined,
            formulaNote: result.pricing.formulaNote,
          }
        : null,
      recommendations,
      totalMatching,
    },
  };
}

export async function createBookingAction(raw: unknown): Promise<
  | { ok: true; data: { bookingNumber: string; bookingId: string } }
  | {
      ok: false;
      code: string;
      message: string;
      failures?: TripFailure[];
      recommendations?: RecommendedVehicle[];
    }
> {
  try {
    const user = await requireAuth();
    const parsed = createBookingSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid booking details.",
      };
    }

    const settings = await getSettings(prisma);
    const startTime = parseTripTime(parsed.data.startTime, settings.timezone);
    const endTime = parseTripTime(parsed.data.endTime, settings.timezone);

    const booking = await createBooking(
      prisma,
      {
        vehicleId: parsed.data.vehicleId,
        serviceType: parsed.data.serviceType,
        startCityId: parsed.data.startCityId,
        endCityId: parsed.data.endCityId,
        startTime,
        endTime,
        customerNote: parsed.data.customerNote,
        licenseNumber: parsed.data.licenseNumber,
        licensePhotoUrl: parsed.data.licensePhotoUrl,
      },
      {
        id: user.id,
        emailVerifiedAt: user.emailVerifiedAt,
        licenseNumber: user.licenseNumber,
        licensePhotoUrl: user.licensePhotoUrl,
      }
    );

    // Send emails after transaction commit (§9.7)
    const fullBooking = await prisma.booking.findUnique({
      where: { id: booking.id },
      include: {
        customer: true,
        vehicle: true,
        driver: { include: { user: true } },
        startCity: true,
        endCity: true,
      },
    });

    if (fullBooking) {
      const priceText = formatCurrency(
        fullBooking.totalPrice.toString(),
        fullBooking.currency
      );
      const whenText = `${formatBusinessDateTime(
        fullBooking.startTime,
        settings.timezone
      )} → ${formatBusinessDateTime(fullBooking.endTime, settings.timezone)}`;
      const routeText = `${fullBooking.startCity.name} to ${fullBooking.endCity.name}`;
      const vehicleName = `${fullBooking.vehicle.year} ${fullBooking.vehicle.make} ${fullBooking.vehicle.model}`;
      const confirmUrl = `${env.NEXT_PUBLIC_SITE_URL}/booking/confirmed/${fullBooking.bookingNumber}`;

      await Promise.allSettled([
        sendTransactionalEmail(prisma, {
          to: fullBooking.customer.email,
          subject: `Booking Confirmed: ${fullBooking.bookingNumber}`,
          template: "booking-confirmed-customer",
          payload: { bookingNumber: fullBooking.bookingNumber },
          html: renderEmailHtml({
            title: "Your booking is confirmed!",
            greeting: `Hi ${fullBooking.customer.name},`,
            bodyLines: [
              `Booking Number: <strong>${fullBooking.bookingNumber}</strong>`,
              `Vehicle: ${vehicleName}`,
              `Route: ${routeText}`,
              `When: ${whenText}`,
              `Total: <strong>${priceText}</strong> (Pay at pickup)`,
            ],
            ctaLabel: "View Confirmation",
            ctaUrl: confirmUrl,
          }),
        }),
        sendTransactionalEmail(prisma, {
          to: fullBooking.driver.user.email,
          subject: `New Trip Assigned: ${fullBooking.bookingNumber}`,
          template: "booking-confirmed-driver",
          payload: { bookingNumber: fullBooking.bookingNumber },
          html: renderEmailHtml({
            title: "You have a new confirmed trip",
            greeting: `Hi ${fullBooking.driver.displayName ?? fullBooking.driver.user.name},`,
            bodyLines: [
              `Booking Number: <strong>${fullBooking.bookingNumber}</strong>`,
              `Customer: ${fullBooking.customer.name} (${fullBooking.customer.phone ?? "No phone"})`,
              `Route: ${routeText}`,
              `When: ${whenText}`,
              `Payout: <strong>${priceText}</strong>`,
            ],
            ctaLabel: "Open Driver Portal",
            ctaUrl: `${env.NEXT_PUBLIC_SITE_URL}/driver/trips/${fullBooking.id}`,
          }),
        }),
        sendTransactionalEmail(prisma, {
          to: settings.contactEmail,
          subject: `Admin Notice — New Booking ${fullBooking.bookingNumber}`,
          template: "booking-confirmed-admin",
          payload: { bookingNumber: fullBooking.bookingNumber },
          html: renderEmailHtml({
            title: `New Booking ${fullBooking.bookingNumber}`,
            greeting: "Hello Admin,",
            bodyLines: [
              `Customer: ${fullBooking.customer.name}`,
              `Vehicle: ${vehicleName}`,
              `Route: ${routeText}`,
              `Total: ${priceText}`,
            ],
            ctaLabel: "View in Admin",
            ctaUrl: `${env.NEXT_PUBLIC_SITE_URL}/admin/bookings/${fullBooking.id}`,
          }),
        }),
        sendDriverBookingWhatsApp({
          driverPhone: fullBooking.driver.user.phone,
          driverName:
            fullBooking.driver.displayName ?? fullBooking.driver.user.name,
          bookingNumber: fullBooking.bookingNumber,
          serviceType: fullBooking.serviceType,
          vehicleName,
          licensePlate: fullBooking.vehicle.licensePlate,
          routeText,
          whenText,
          customerName: fullBooking.customer.name,
          customerPhone: fullBooking.customer.phone,
          customerNote: fullBooking.customerNote,
          priceText,
          tripUrl: `${env.NEXT_PUBLIC_SITE_URL}/driver/trips/${fullBooking.id}`,
        }),
      ]);
    }

    revalidatePath("/account/bookings");
    revalidatePath("/driver/trips");
    revalidatePath("/admin/bookings");

    return {
      ok: true,
      data: { bookingNumber: booking.bookingNumber, bookingId: booking.id },
    };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    if (err instanceof BookingConflictError) {
      return {
        ok: false,
        code: "CONFLICT",
        message: "Sorry, this vehicle was just booked by someone else.",
      };
    }
    if (err instanceof BookingRejectedError) {
      return {
        ok: false,
        code: "REJECTED",
        message: err.message,
        failures: err.failures,
      };
    }
    if (err instanceof BookingRuleError) {
      return {
        ok: false,
        code: err.code,
        message: err.message,
      };
    }
    return {
      ok: false,
      code: "ERROR",
      message: "Something went wrong while confirming your booking. Please try again.",
    };
  }
}

export async function cancelMyBookingAction(
  raw: unknown
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  try {
    const user = await requireAuth();
    const parsed = cancelBookingSchema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, code: "VALIDATION_ERROR", message: "Invalid request." };
    }

    const updated = await cancelBookingByCustomer(
      prisma,
      parsed.data.bookingId,
      user.id,
      parsed.data.reason
    );

    const full = await prisma.booking.findUnique({
      where: { id: updated.id },
      include: {
        customer: true,
        driver: { include: { user: true } },
      },
    });
    const settings = await getSettings(prisma);

    if (full) {
      await Promise.allSettled([
        sendTransactionalEmail(prisma, {
          to: full.customer.email,
          subject: `Booking Cancelled: ${full.bookingNumber}`,
          template: "booking-cancelled",
          html: renderEmailHtml({
            title: "Booking cancelled",
            greeting: `Hi ${full.customer.name},`,
            bodyLines: [
              `Your booking <strong>${full.bookingNumber}</strong> has been cancelled as requested.`,
            ],
          }),
        }),
        sendTransactionalEmail(prisma, {
          to: full.driver.user.email,
          subject: `Trip Cancelled: ${full.bookingNumber}`,
          template: "booking-cancelled-driver",
          html: renderEmailHtml({
            title: "Trip cancelled by customer",
            greeting: `Hi ${full.driver.displayName ?? full.driver.user.name},`,
            bodyLines: [
              `Booking <strong>${full.bookingNumber}</strong> was cancelled by the customer. Your calendar is now free for those dates.`,
            ],
          }),
        }),
        sendTransactionalEmail(prisma, {
          to: settings.contactEmail,
          subject: `Booking Cancelled by Customer: ${full.bookingNumber}`,
          template: "booking-cancelled-admin",
          html: renderEmailHtml({
            title: "Booking cancelled by customer",
            greeting: "Hello Admin,",
            bodyLines: [
              `Booking <strong>${full.bookingNumber}</strong> was cancelled by ${full.customer.name}.`,
            ],
          }),
        }),
      ]);
    }

    revalidatePath("/account/bookings");
    revalidatePath(`/account/bookings/${updated.id}`);
    revalidatePath("/driver/trips");
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthError || err instanceof BookingRuleError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not cancel booking." };
  }
}
