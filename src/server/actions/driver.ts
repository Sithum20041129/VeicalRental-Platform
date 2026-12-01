"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { generateVehicleSlug } from "@/lib/slug";
import {
  onboardingStep1Schema,
  onboardingStep2Schema,
  onboardingStep3Schema,
  onboardingStep4Schema,
  driverProfileEditSchema,
  driverVehicleSchema,
  blockOutSchema,
  pricingRequestSchema,
} from "@/validation/driver";
import { requireRole, AuthError } from "@/server/auth/requireRole";
import { assertOwnsVehicle } from "@/server/auth/guards";
import { getSettings } from "@/server/services/settings";
import { getServiceVehiclePolicy } from "@/server/services/site-services";
import { validateVehicleServicePolicy } from "@/server/services/service-policy";
import { deriveOfferedServiceFromTypes } from "@/lib/services-catalog";
import {
  startTrip,
  completeTrip,
  BookingRuleError,
} from "@/server/services/booking";
import { sendTransactionalEmail, renderEmailHtml } from "@/server/services/email";

type Result<T = void> =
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

async function getOrCreateDriverProfile(userId: string) {
  const existing = await prisma.driverProfile.findUnique({
    where: { userId },
    include: { vehicles: true, homeCity: true },
  });
  if (existing) return existing;
  return prisma.driverProfile.create({
    data: { userId, onboardingStep: 1, isProfileComplete: false },
    include: { vehicles: true, homeCity: true },
  });
}

export async function saveOnboardingStep1Action(raw: unknown): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const parsed = onboardingStep1Schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your personal details.",
        fields: zodFields(parsed.error),
      };
    }

    const profile = await getOrCreateDriverProfile(user.id);
    await prisma.driverProfile.update({
      where: { id: profile.id },
      data: {
        displayName: parsed.data.displayName,
        age: parsed.data.age,
        yearsExperience: parsed.data.yearsExperience,
        bio: parsed.data.bio,
        photoUrl: parsed.data.photoUrl,
        onboardingStep: Math.max(profile.onboardingStep, 2),
      },
    });

    revalidatePath("/driver");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save Step 1." };
  }
}

export async function saveOnboardingStep2Action(raw: unknown): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const parsed = onboardingStep2Schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please select your cities and service type.",
        fields: zodFields(parsed.error),
      };
    }

    const profile = await getOrCreateDriverProfile(user.id);
    const citySet = new Set([parsed.data.homeCityId, ...parsed.data.serviceCityIds]);

    await prisma.$transaction(async (tx) => {
      await tx.driverProfile.update({
        where: { id: profile.id },
        data: {
          homeCityId: parsed.data.homeCityId,
          onboardingStep: Math.max(profile.onboardingStep, 3),
        },
      });

      await tx.driverServiceCity.deleteMany({
        where: { driverProfileId: profile.id },
      });

      await tx.driverServiceCity.createMany({
        data: Array.from(citySet).map((cityId) => ({
          driverProfileId: profile.id,
          cityId,
        })),
      });

      if (profile.vehicles[0]) {
        await tx.vehicle.update({
          where: { id: profile.vehicles[0].id },
          data: { offeredService: parsed.data.offeredService },
        });
      }
    });

    // Also persist offeredService choice in onboardingStep metadata if no vehicle yet:
    // Step 3 reads offeredService from passed form or existing vehicle.
    revalidatePath("/driver");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save Step 2." };
  }
}

export async function saveOnboardingStep3Action(
  raw: unknown,
  offeredServiceInput?: "WITH_DRIVER" | "WITHOUT_DRIVER" | "BOTH"
): Promise<Result<{ vehicleId: string }>> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const parsed = onboardingStep3Schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your vehicle details.",
        fields: zodFields(parsed.error),
      };
    }

    const profile = await getOrCreateDriverProfile(user.id);
    const cityName = profile.homeCity?.name ?? "colombo";
    const existingVehicle = profile.vehicles[0];

    const plateConflict = await prisma.vehicle.findFirst({
      where: {
        licensePlate: parsed.data.licensePlate.toUpperCase(),
        ...(existingVehicle ? { id: { not: existingVehicle.id } } : {}),
      },
    });
    if (plateConflict) {
      return {
        ok: false,
        code: "PLATE_EXISTS",
        message: "A vehicle with this licence plate is already registered.",
        fields: { licensePlate: "This licence plate is already registered." },
      };
    }

    let vehicleId: string;
    if (existingVehicle) {
      const updated = await prisma.vehicle.update({
        where: { id: existingVehicle.id },
        data: {
          make: parsed.data.make,
          model: parsed.data.model,
          year: parsed.data.year,
          vehicleType: parsed.data.vehicleType,
          licensePlate: parsed.data.licensePlate.toUpperCase(),
          seats: parsed.data.seats,
          transmission: parsed.data.transmission,
          hasAC: parsed.data.hasAC,
          kmPerLiter: parsed.data.kmPerLiter,
          description: parsed.data.description,
          conditions: parsed.data.conditions,
          photos: parsed.data.photos,
          ...(offeredServiceInput ? { offeredService: offeredServiceInput } : {}),
        },
      });
      vehicleId = updated.id;
    } else {
      const slug = generateVehicleSlug({
        year: parsed.data.year,
        make: parsed.data.make,
        model: parsed.data.model,
        city: cityName,
      });
      const created = await prisma.vehicle.create({
        data: {
          driverProfileId: profile.id,
          slug,
          make: parsed.data.make,
          model: parsed.data.model,
          year: parsed.data.year,
          vehicleType: parsed.data.vehicleType,
          licensePlate: parsed.data.licensePlate.toUpperCase(),
          seats: parsed.data.seats,
          transmission: parsed.data.transmission,
          hasAC: parsed.data.hasAC,
          kmPerLiter: parsed.data.kmPerLiter,
          description: parsed.data.description,
          conditions: parsed.data.conditions,
          photos: parsed.data.photos,
          offeredService: offeredServiceInput ?? "WITH_DRIVER",
          isListed: true,
        },
      });
      vehicleId = created.id;
    }

    await prisma.driverProfile.update({
      where: { id: profile.id },
      data: { onboardingStep: Math.max(profile.onboardingStep, 4) },
    });

    revalidatePath("/driver");
    return { ok: true, data: { vehicleId } };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save vehicle details." };
  }
}

export async function saveOnboardingStep4Action(raw: unknown): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const parsed = onboardingStep4Schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your pricing selection.",
        fields: zodFields(parsed.error),
      };
    }

    const profile = await getOrCreateDriverProfile(user.id);
    const vehicle = profile.vehicles[0];
    if (
      !profile.displayName ||
      !profile.homeCityId ||
      !vehicle ||
      vehicle.photos.length < 4
    ) {
      return {
        ok: false,
        code: "INCOMPLETE_STEPS",
        message: "Please complete steps 1 to 3 before finishing.",
      };
    }

    if (parsed.data.mode === "custom" && parsed.data.requests?.length) {
      const settings = await getSettings(prisma);
      for (const req of parsed.data.requests) {
        await prisma.pricingRequest.deleteMany({
          where: {
            vehicleId: vehicle.id,
            serviceType: req.serviceType,
            status: "PENDING",
          },
        });
        await prisma.pricingRequest.create({
          data: {
            vehicleId: vehicle.id,
            serviceType: req.serviceType,
            hourlyRate: req.hourlyRate.toFixed(2),
            dailyRate: req.dailyRate.toFixed(2),
            status: "PENDING",
          },
        });
      }
      await sendTransactionalEmail(prisma, {
        to: settings.contactEmail,
        subject: `New Pricing Request from ${profile.displayName}`,
        template: "pricing-request-submitted",
        html: renderEmailHtml({
          title: "New Driver Pricing Request",
          greeting: "Hello Admin,",
          bodyLines: [
            `${profile.displayName} requested custom rates for ${vehicle.year} ${vehicle.make} ${vehicle.model}.`,
          ],
          ctaLabel: "Review Pricing Requests",
          ctaUrl: `${env.NEXT_PUBLIC_SITE_URL}/admin/pricing?tab=requests`,
        }),
      });
    }

    await prisma.driverProfile.update({
      where: { id: profile.id },
      data: {
        isProfileComplete: true,
        onboardingStep: 4,
      },
    });

    revalidatePath("/");
    revalidatePath("/vehicles");
    revalidatePath("/driver");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not complete onboarding." };
  }
}

export async function toggleVehicleListingAction(
  vehicleId: string,
  isListed: boolean
): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    if (user.role !== "ADMIN") {
      await assertOwnsVehicle(vehicleId, user.id);
    }
    await prisma.vehicle.update({
      where: { id: vehicleId },
      data: { isListed },
    });
    revalidatePath("/driver");
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not update listing status." };
  }
}

export async function updateDriverProfileAction(raw: unknown): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const step1 = onboardingStep1Schema.safeParse(raw);
    const step2 = driverProfileEditSchema.safeParse(raw);
    if (!step1.success || !step2.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your profile and city details.",
      };
    }

    const profile = await getOrCreateDriverProfile(user.id);
    const citySet = new Set([step2.data.homeCityId, ...step2.data.serviceCityIds]);

    await prisma.$transaction(async (tx) => {
      await tx.driverProfile.update({
        where: { id: profile.id },
        data: {
          displayName: step1.data.displayName,
          age: step1.data.age,
          yearsExperience: step1.data.yearsExperience,
          bio: step1.data.bio,
          photoUrl: step1.data.photoUrl,
          homeCityId: step2.data.homeCityId,
        },
      });
      await tx.driverServiceCity.deleteMany({
        where: { driverProfileId: profile.id },
      });
      await tx.driverServiceCity.createMany({
        data: Array.from(citySet).map((cityId) => ({
          driverProfileId: profile.id,
          cityId,
        })),
      });
    });

    revalidatePath("/driver/profile");
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not update driver profile." };
  }
}

export async function createDriverVehicleAction(
  raw: unknown
): Promise<Result<{ vehicleId: string }>> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const parsed = driverVehicleSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your vehicle details.",
        fields: zodFields(parsed.error),
      };
    }

    const profile = await getOrCreateDriverProfile(user.id);
    const plate = parsed.data.licensePlate.toUpperCase();

    const plateConflict = await prisma.vehicle.findFirst({
      where: { licensePlate: plate },
    });
    if (plateConflict) {
      return {
        ok: false,
        code: "PLATE_EXISTS",
        message: "A vehicle with this licence plate is already registered.",
        fields: { licensePlate: "This licence plate is already registered." },
      };
    }

    const policy = await getServiceVehiclePolicy(prisma);
    const check = validateVehicleServicePolicy(
      parsed.data.serviceTypes,
      policy,
      profile.vehicles
    );
    if (!check.ok) {
      return {
        ok: false,
        code: "SERVICE_POLICY_CONFLICT",
        message: check.message,
      };
    }

    const cityName = profile.homeCity?.name ?? "colombo";
    const slug = generateVehicleSlug({
      year: parsed.data.year,
      make: parsed.data.make,
      model: parsed.data.model,
      city: cityName,
    });

    const created = await prisma.vehicle.create({
      data: {
        driverProfileId: profile.id,
        slug,
        make: parsed.data.make,
        model: parsed.data.model,
        year: parsed.data.year,
        vehicleType: parsed.data.vehicleType,
        licensePlate: plate,
        seats: parsed.data.seats,
        transmission: parsed.data.transmission,
        hasAC: parsed.data.hasAC,
        kmPerLiter: parsed.data.kmPerLiter,
        description: parsed.data.description,
        conditions: parsed.data.conditions,
        photos: parsed.data.photos,
        offeredService: deriveOfferedServiceFromTypes(parsed.data.serviceTypes),
        serviceTypes: parsed.data.serviceTypes,
        isListed: true,
      },
    });

    revalidatePath("/driver");
    revalidatePath("/driver/vehicle");
    revalidatePath("/driver/pricing");
    revalidatePath("/driver/availability");
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: { vehicleId: created.id } };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not add vehicle." };
  }
}

export async function updateDriverVehicleAction(
  vehicleId: string,
  raw: unknown
): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const ownedVehicle =
      user.role === "ADMIN"
        ? await prisma.vehicle.findUnique({ where: { id: vehicleId } })
        : await assertOwnsVehicle(vehicleId, user.id);

    if (!ownedVehicle) {
      return { ok: false, code: "NOT_FOUND", message: "Vehicle not found." };
    }

    const parsed = driverVehicleSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check your vehicle details.",
        fields: zodFields(parsed.error),
      };
    }

    const plate = parsed.data.licensePlate.toUpperCase();
    const plateConflict = await prisma.vehicle.findFirst({
      where: {
        licensePlate: plate,
        id: { not: vehicleId },
      },
    });
    if (plateConflict) {
      return {
        ok: false,
        code: "PLATE_EXISTS",
        message: "A vehicle with this licence plate is already registered.",
        fields: { licensePlate: "This licence plate is already registered." },
      };
    }

    const [policy, otherVehicles] = await Promise.all([
      getServiceVehiclePolicy(prisma),
      prisma.vehicle.findMany({
        where: {
          driverProfileId: ownedVehicle.driverProfileId,
          id: { not: vehicleId },
        },
        select: {
          id: true,
          year: true,
          make: true,
          model: true,
          licensePlate: true,
          offeredService: true,
          serviceTypes: true,
        },
      }),
    ]);

    const check = validateVehicleServicePolicy(
      parsed.data.serviceTypes,
      policy,
      otherVehicles
    );
    if (!check.ok) {
      return {
        ok: false,
        code: "SERVICE_POLICY_CONFLICT",
        message: check.message,
      };
    }

    await prisma.vehicle.update({
      where: { id: vehicleId },
      data: {
        make: parsed.data.make,
        model: parsed.data.model,
        year: parsed.data.year,
        vehicleType: parsed.data.vehicleType,
        licensePlate: plate,
        seats: parsed.data.seats,
        transmission: parsed.data.transmission,
        hasAC: parsed.data.hasAC,
        kmPerLiter: parsed.data.kmPerLiter,
        description: parsed.data.description,
        conditions: parsed.data.conditions,
        photos: parsed.data.photos,
        offeredService: deriveOfferedServiceFromTypes(parsed.data.serviceTypes),
        serviceTypes: parsed.data.serviceTypes,
      },
    });

    revalidatePath("/driver");
    revalidatePath("/driver/vehicle");
    revalidatePath("/driver/pricing");
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not update vehicle." };
  }
}

export async function addVehicleBlockAction(
  vehicleId: string,
  raw: unknown
): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    if (user.role !== "ADMIN") {
      await assertOwnsVehicle(vehicleId, user.id);
    }
    const parsed = blockOutSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Select valid start and end dates.",
        fields: zodFields(parsed.error),
      };
    }

    const startTime = new Date(parsed.data.startTime);
    const endTime = new Date(parsed.data.endTime);
    if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime()) || endTime <= startTime) {
      return {
        ok: false,
        code: "INVALID_DATES",
        message: "End time must be after start time.",
      };
    }

    // DRV-09: Reject blocks overlapping existing CONFIRMED/IN_PROGRESS bookings
    const overlapping = await prisma.booking.findFirst({
      where: {
        vehicleId,
        status: { in: ["CONFIRMED", "IN_PROGRESS"] },
        startTime: { lt: endTime },
        blockedUntil: { gt: startTime },
      },
      select: { bookingNumber: true },
    });

    if (overlapping) {
      return {
        ok: false,
        code: "OVERLAPS_BOOKING",
        message: `Cannot block these dates because booking ${overlapping.bookingNumber} is already confirmed during this window.`,
      };
    }

    await prisma.vehicleBlock.create({
      data: {
        vehicleId,
        startTime,
        endTime,
        reason: parsed.data.reason || null,
      },
    });

    revalidatePath("/driver/availability");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not add block-out dates." };
  }
}

export async function removeVehicleBlockAction(blockId: string): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const block = await prisma.vehicleBlock.findUnique({
      where: { id: blockId },
      include: { vehicle: { include: { driverProfile: true } } },
    });
    if (!block) {
      return { ok: false, code: "NOT_FOUND", message: "Block not found." };
    }
    if (user.role !== "ADMIN" && block.vehicle.driverProfile.userId !== user.id) {
      return { ok: false, code: "FORBIDDEN", message: "Access denied." };
    }

    await prisma.vehicleBlock.delete({ where: { id: blockId } });
    revalidatePath("/driver/availability");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not remove block-out." };
  }
}

export async function submitPricingRequestAction(raw: unknown): Promise<Result> {
  try {
    const user = await requireRole("DRIVER");
    const parsed = pricingRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please enter valid hourly and daily rates.",
        fields: zodFields(parsed.error),
      };
    }

    const vehicle = await assertOwnsVehicle(parsed.data.vehicleId, user.id);

    // Replace existing pending request for same vehicle + serviceType (§6.3)
    await prisma.pricingRequest.deleteMany({
      where: {
        vehicleId: vehicle.id,
        serviceType: parsed.data.serviceType,
        status: "PENDING",
      },
    });

    await prisma.pricingRequest.create({
      data: {
        vehicleId: vehicle.id,
        serviceType: parsed.data.serviceType,
        hourlyRate: parsed.data.hourlyRate.toFixed(2),
        dailyRate: parsed.data.dailyRate.toFixed(2),
        status: "PENDING",
      },
    });

    const settings = await getSettings(prisma);
    await sendTransactionalEmail(prisma, {
      to: settings.contactEmail,
      subject: `Pricing Change Request: ${vehicle.year} ${vehicle.make} ${vehicle.model}`,
      template: "pricing-request-submitted",
      html: renderEmailHtml({
        title: "New Pricing Request",
        greeting: "Hello Admin,",
        bodyLines: [
          `${user.name} submitted a new pricing request for ${vehicle.year} ${vehicle.make} ${vehicle.model} (${parsed.data.serviceType}).`,
        ],
        ctaLabel: "Review in Admin",
        ctaUrl: `${env.NEXT_PUBLIC_SITE_URL}/admin/pricing`,
      }),
    });

    revalidatePath("/driver/pricing");
    revalidatePath("/admin/pricing");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not submit pricing request." };
  }
}

export async function startTripAction(bookingId: string): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    await startTrip(prisma, bookingId, { userId: user.id, role: user.role });
    revalidatePath("/driver");
    revalidatePath("/driver/trips");
    revalidatePath(`/driver/trips/${bookingId}`);
    revalidatePath("/account/bookings");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError || err instanceof BookingRuleError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not start trip." };
  }
}

export async function completeTripAction(bookingId: string): Promise<Result> {
  try {
    const user = await requireRole("DRIVER", "ADMIN");
    const completed = await completeTrip(prisma, bookingId, {
      userId: user.id,
      role: user.role,
    });

    const full = await prisma.booking.findUnique({
      where: { id: completed.id },
      include: { customer: true, vehicle: true },
    });
    if (full) {
      await sendTransactionalEmail(prisma, {
        to: full.customer.email,
        subject: `Trip Completed — Thank you for riding with RideFlow (${full.bookingNumber})`,
        template: "trip-completed",
        html: renderEmailHtml({
          title: "Thank you for your trip!",
          greeting: `Hi ${full.customer.name},`,
          bodyLines: [
            `Your trip <strong>${full.bookingNumber}</strong> in the ${full.vehicle.year} ${full.vehicle.make} ${full.vehicle.model} has been marked as completed.`,
            "We hope you had a safe and comfortable journey!",
          ],
          ctaLabel: "View Trip Summary",
          ctaUrl: `${env.NEXT_PUBLIC_SITE_URL}/account/bookings/${full.id}`,
        }),
      });
    }

    revalidatePath("/driver");
    revalidatePath("/driver/trips");
    revalidatePath(`/driver/trips/${bookingId}`);
    revalidatePath("/account/bookings");
    revalidatePath("/admin/analytics");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError || err instanceof BookingRuleError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not complete trip." };
  }
}
