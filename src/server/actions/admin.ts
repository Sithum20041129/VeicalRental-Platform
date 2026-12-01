"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { slugifyPart } from "@/lib/slug";
import {
  globalPricingMatrixSchema,
  driverPricingSchema,
  reviewPricingRequestSchema,
  adminCancelBookingSchema,
  settingsUpdateSchema,
  citySchema,
  siteServiceSchema,
  serviceVehiclePolicySchema,
} from "@/validation/admin";
import { requireRole, AuthError } from "@/server/auth/requireRole";
import {
  promoteUserToDriver,
  checkDriverRemoval,
  removeDriverSoft,
  restoreDriver,
} from "@/server/services/driver";
import {
  cancelBookingByAdmin,
  BookingRuleError,
} from "@/server/services/booking";
import { updateSettings } from "@/server/services/settings";
import {
  getSiteServices,
  saveSiteServices,
  getServiceVehiclePolicy,
  saveServiceVehiclePolicy,
} from "@/server/services/site-services";
import { recordAuditLog } from "@/server/services/audit";
import { sendTransactionalEmail, renderEmailHtml } from "@/server/services/email";

type Result<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string };

export async function findUsersByEmailAction(emailQuery: string) {
  await requireRole("ADMIN");
  const q = emailQuery.trim().toLowerCase();
  if (!q) return [];

  return prisma.user.findMany({
    where: {
      email: { contains: q, mode: "insensitive" },
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      _count: { select: { bookings: true } },
      driverProfile: {
        select: { id: true, isRemoved: true, isProfileComplete: true },
      },
    },
    take: 20,
    orderBy: { createdAt: "desc" },
  });
}

export async function promoteToDriverAction(
  targetUserId: string
): Promise<Result<{ driverProfileId: string }>> {
  try {
    const admin = await requireRole("ADMIN");
    const res = await promoteUserToDriver(prisma, targetUserId, admin.id);

    await sendTransactionalEmail(prisma, {
      to: res.userEmail,
      subject: "You have been promoted to a RideFlow Driver!",
      template: "driver-promoted",
      html: renderEmailHtml({
        title: "Welcome to the RideFlow Driver Team!",
        greeting: `Hi ${res.userName},`,
        bodyLines: [
          "An administrator has upgraded your account to Driver status.",
          "Log in to open your Driver Portal and complete the 4-step onboarding wizard so your vehicle can go live.",
        ],
        ctaLabel: "Open Driver Portal",
        ctaUrl: `${env.NEXT_PUBLIC_SITE_URL}/driver/onboarding/1`,
      }),
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin/drivers");
    return { ok: true, data: { driverProfileId: res.driverProfileId } };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return {
      ok: false,
      code: "ERROR",
      message: err instanceof Error ? err.message : "Could not promote user.",
    };
  }
}

export async function checkDriverRemovalAction(driverProfileId: string) {
  await requireRole("ADMIN");
  return checkDriverRemoval(prisma, driverProfileId);
}

export async function removeDriverAction(
  driverProfileId: string
): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const profile = await prisma.driverProfile.findUnique({
      where: { id: driverProfileId },
      include: { user: true },
    });
    const res = await removeDriverSoft(prisma, driverProfileId, admin.id);
    if (!res.ok) {
      return {
        ok: false,
        code: "HAS_FUTURE_BOOKINGS",
        message: res.error ?? "Driver has active bookings.",
      };
    }

    if (profile) {
      await sendTransactionalEmail(prisma, {
        to: profile.user.email,
        subject: "Your RideFlow Driver status has been updated",
        template: "driver-removed",
        html: renderEmailHtml({
          title: "Driver account deactivated",
          greeting: `Hi ${profile.displayName ?? profile.user.name},`,
          bodyLines: [
            "Your driver listing has been removed by an administrator. Your customer account and booking history remain accessible.",
          ],
        }),
      });
    }

    revalidatePath("/admin/drivers");
    revalidatePath(`/admin/drivers/${driverProfileId}`);
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not remove driver." };
  }
}

export async function restoreDriverAction(
  driverProfileId: string
): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    await restoreDriver(prisma, driverProfileId, admin.id);
    revalidatePath("/admin/drivers");
    revalidatePath(`/admin/drivers/${driverProfileId}`);
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not restore driver." };
  }
}

export async function adminCancelBookingAction(raw: unknown): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = adminCancelBookingSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Cancellation reason is required.",
      };
    }

    const updated = await cancelBookingByAdmin(
      prisma,
      parsed.data.bookingId,
      admin.id,
      parsed.data.reason
    );

    const full = await prisma.booking.findUnique({
      where: { id: updated.id },
      include: { customer: true, driver: { include: { user: true } } },
    });

    if (full) {
      await Promise.all([
        sendTransactionalEmail(prisma, {
          to: full.customer.email,
          subject: `Booking Cancelled: ${full.bookingNumber}`,
          template: "admin-booking-cancelled",
          html: renderEmailHtml({
            title: "Your booking was cancelled by RideFlow",
            greeting: `Hi ${full.customer.name},`,
            bodyLines: [
              `Booking <strong>${full.bookingNumber}</strong> has been cancelled.`,
              `Reason: ${parsed.data.reason}`,
            ],
          }),
        }),
        sendTransactionalEmail(prisma, {
          to: full.driver.user.email,
          subject: `Trip Cancelled by Admin: ${full.bookingNumber}`,
          template: "admin-booking-cancelled-driver",
          html: renderEmailHtml({
            title: "Trip cancelled by admin",
            greeting: `Hi ${full.driver.displayName ?? full.driver.user.name},`,
            bodyLines: [
              `Booking <strong>${full.bookingNumber}</strong> was cancelled by an administrator.`,
              `Reason: ${parsed.data.reason}`,
            ],
          }),
        }),
      ]);
    }

    revalidatePath("/admin/bookings");
    revalidatePath(`/admin/bookings/${updated.id}`);
    revalidatePath("/driver/trips");
    revalidatePath("/account/bookings");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError || err instanceof BookingRuleError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not cancel booking." };
  }
}

export async function saveGlobalPricingAction(raw: unknown): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = globalPricingMatrixSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please ensure all rates are positive numbers.",
      };
    }

    await prisma.$transaction(async (tx) => {
      for (const item of parsed.data.items) {
        await tx.globalPricing.upsert({
          where: {
            vehicleType_serviceType: {
              vehicleType: item.vehicleType,
              serviceType: item.serviceType,
            },
          },
          update: {
            hourlyRate: item.hourlyRate.toFixed(2),
            dailyRate: item.dailyRate.toFixed(2),
            updatedById: admin.id,
          },
          create: {
            vehicleType: item.vehicleType,
            serviceType: item.serviceType,
            hourlyRate: item.hourlyRate.toFixed(2),
            dailyRate: item.dailyRate.toFixed(2),
            updatedById: admin.id,
          },
        });
      }
      await recordAuditLog(tx, {
        actorId: admin.id,
        action: "GLOBAL_PRICING_UPDATED",
        entityType: "GlobalPricing",
        entityId: "matrix",
        meta: { count: parsed.data.items.length },
      });
    });

    revalidatePath("/admin/pricing");
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save global pricing." };
  }
}

export async function setDriverPricingAction(raw: unknown): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = driverPricingSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Enter valid positive rates.",
      };
    }

    await prisma.driverPricing.upsert({
      where: {
        vehicleId_serviceType: {
          vehicleId: parsed.data.vehicleId,
          serviceType: parsed.data.serviceType,
        },
      },
      update: {
        hourlyRate: parsed.data.hourlyRate.toFixed(2),
        dailyRate: parsed.data.dailyRate.toFixed(2),
        setBy: "ADMIN",
      },
      create: {
        vehicleId: parsed.data.vehicleId,
        serviceType: parsed.data.serviceType,
        hourlyRate: parsed.data.hourlyRate.toFixed(2),
        dailyRate: parsed.data.dailyRate.toFixed(2),
        setBy: "ADMIN",
      },
    });

    await recordAuditLog(prisma, {
      actorId: admin.id,
      action: "DRIVER_PRICING_SET",
      entityType: "Vehicle",
      entityId: parsed.data.vehicleId,
      meta: {
        serviceType: parsed.data.serviceType,
        hourlyRate: parsed.data.hourlyRate,
        dailyRate: parsed.data.dailyRate,
      },
    });

    revalidatePath("/admin/pricing");
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save driver pricing." };
  }
}

export async function removeDriverPricingAction(
  vehicleId: string,
  serviceType: "WITH_DRIVER" | "WITHOUT_DRIVER"
): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    await prisma.driverPricing.deleteMany({
      where: { vehicleId, serviceType },
    });

    await recordAuditLog(prisma, {
      actorId: admin.id,
      action: "DRIVER_PRICING_REMOVED",
      entityType: "Vehicle",
      entityId: vehicleId,
      meta: { serviceType },
    });

    revalidatePath("/admin/pricing");
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not remove override." };
  }
}

export async function reviewPricingRequestAction(raw: unknown): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = reviewPricingRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid review payload.",
      };
    }

    const req = await prisma.pricingRequest.findUnique({
      where: { id: parsed.data.requestId },
      include: {
        vehicle: {
          include: { driverProfile: { include: { user: true } } },
        },
      },
    });
    if (!req) {
      return { ok: false, code: "NOT_FOUND", message: "Pricing request not found." };
    }

    const finalHourly =
      parsed.data.decision === "EDIT_AND_APPROVE" && parsed.data.hourlyRate
        ? parsed.data.hourlyRate
        : Number(req.hourlyRate.toString());
    const finalDaily =
      parsed.data.decision === "EDIT_AND_APPROVE" && parsed.data.dailyRate
        ? parsed.data.dailyRate
        : Number(req.dailyRate.toString());

    const isApprove =
      parsed.data.decision === "APPROVE" ||
      parsed.data.decision === "EDIT_AND_APPROVE";

    await prisma.$transaction(async (tx) => {
      await tx.pricingRequest.update({
        where: { id: req.id },
        data: {
          status: isApprove ? "APPROVED" : "REJECTED",
          adminNote: parsed.data.adminNote?.trim() || null,
          reviewedAt: new Date(),
          reviewedById: admin.id,
          ...(parsed.data.decision === "EDIT_AND_APPROVE"
            ? {
                hourlyRate: finalHourly.toFixed(2),
                dailyRate: finalDaily.toFixed(2),
              }
            : {}),
        },
      });

      if (isApprove) {
        await tx.driverPricing.upsert({
          where: {
            vehicleId_serviceType: {
              vehicleId: req.vehicleId,
              serviceType: req.serviceType,
            },
          },
          update: {
            hourlyRate: finalHourly.toFixed(2),
            dailyRate: finalDaily.toFixed(2),
            setBy: "DRIVER",
          },
          create: {
            vehicleId: req.vehicleId,
            serviceType: req.serviceType,
            hourlyRate: finalHourly.toFixed(2),
            dailyRate: finalDaily.toFixed(2),
            setBy: "DRIVER",
          },
        });
      }

      await recordAuditLog(tx, {
        actorId: admin.id,
        action: isApprove ? "PRICING_REQUEST_APPROVED" : "PRICING_REQUEST_REJECTED",
        entityType: "PricingRequest",
        entityId: req.id,
        meta: {
          vehicleId: req.vehicleId,
          serviceType: req.serviceType,
          hourlyRate: finalHourly,
          dailyRate: finalDaily,
          note: parsed.data.adminNote,
        },
      });
    });

    await sendTransactionalEmail(prisma, {
      to: req.vehicle.driverProfile.user.email,
      subject: isApprove
        ? "Your pricing request was approved"
        : "Update on your pricing request",
      template: isApprove ? "pricing-approved" : "pricing-rejected",
      html: renderEmailHtml({
        title: isApprove ? "Pricing request approved" : "Pricing request rejected",
        greeting: `Hi ${req.vehicle.driverProfile.displayName ?? req.vehicle.driverProfile.user.name},`,
        bodyLines: isApprove
          ? [
              `Your custom rates for ${req.vehicle.year} ${req.vehicle.make} ${req.vehicle.model} (${req.serviceType}) are now active for new bookings.`,
              parsed.data.adminNote ? `Admin note: ${parsed.data.adminNote}` : "",
            ].filter(Boolean)
          : [
              `Your pricing request for ${req.vehicle.year} ${req.vehicle.make} ${req.vehicle.model} was not approved.`,
              `Reason: ${parsed.data.adminNote}`,
            ],
      }),
    });

    revalidatePath("/admin/pricing");
    revalidatePath("/driver/pricing");
    revalidatePath("/vehicles");
    revalidateTag("vehicles");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not review pricing request." };
  }
}

export async function updateSettingsAction(raw: unknown): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = settingsUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Invalid settings values.",
      };
    }

    await updateSettings(prisma, parsed.data);
    await recordAuditLog(prisma, {
      actorId: admin.id,
      action: "SETTINGS_UPDATED",
      entityType: "Setting",
      entityId: "global",
      meta: parsed.data,
    });

    revalidatePath("/admin/settings");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save settings." };
  }
}

export async function upsertCityAction(
  id: string | null,
  raw: unknown
): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = citySchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please enter a valid city name.",
      };
    }

    const slug = slugifyPart(parsed.data.name);
    if (id) {
      await prisma.city.update({
        where: { id },
        data: {
          name: parsed.data.name,
          region: parsed.data.region || null,
          isActive: parsed.data.isActive,
        },
      });
    } else {
      await prisma.city.create({
        data: {
          name: parsed.data.name,
          slug,
          region: parsed.data.region || null,
          isActive: parsed.data.isActive,
        },
      });
    }

    await recordAuditLog(prisma, {
      actorId: admin.id,
      action: id ? "CITY_UPDATED" : "CITY_CREATED",
      entityType: "City",
      entityId: id ?? slug,
      meta: parsed.data,
    });

    revalidatePath("/admin/cities");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save city." };
  }
}

export async function upsertSiteServiceAction(
  id: string | null,
  raw: unknown
): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = siteServiceSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message ?? "Please check the service details.",
      };
    }

    const current = await getSiteServices(prisma);
    const serviceId = id ?? `${slugifyPart(parsed.data.title)}-${Date.now().toString(36)}`;
    const next = id
      ? current.map((s) => (s.id === id ? { ...s, ...parsed.data } : s))
      : [...current, { id: serviceId, ...parsed.data }];

    await saveSiteServices(prisma, next);

    if (parsed.data.serviceType !== "GENERAL") {
      const policy = await getServiceVehiclePolicy(prisma);
      if (policy[parsed.data.serviceType] !== parsed.data.allowMultipleVehicles) {
        await saveServiceVehiclePolicy(prisma, {
          ...policy,
          [parsed.data.serviceType]: parsed.data.allowMultipleVehicles,
        });
      }
    }

    await recordAuditLog(prisma, {
      actorId: admin.id,
      action: id ? "SERVICE_UPDATED" : "SERVICE_CREATED",
      entityType: "SiteService",
      entityId: serviceId,
      meta: parsed.data,
    });

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/admin/services");
    revalidatePath("/driver/vehicle");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not save service." };
  }
}

export async function updateServiceVehiclePolicyAction(
  raw: unknown
): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = serviceVehiclePolicySchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Invalid service vehicle policy.",
      };
    }

    await saveServiceVehiclePolicy(prisma, parsed.data);

    const services = await getSiteServices(prisma);
    const synced = services.map((s) =>
      s.serviceType === "WITH_DRIVER"
        ? { ...s, allowMultipleVehicles: parsed.data.WITH_DRIVER }
        : s.serviceType === "WITHOUT_DRIVER"
          ? { ...s, allowMultipleVehicles: parsed.data.WITHOUT_DRIVER }
          : s
    );
    await saveSiteServices(prisma, synced);

    await recordAuditLog(prisma, {
      actorId: admin.id,
      action: "SERVICE_POLICY_UPDATED",
      entityType: "ServiceVehiclePolicy",
      entityId: "serviceVehiclePolicy",
      meta: parsed.data,
    });

    revalidatePath("/admin/services");
    revalidatePath("/driver/vehicle");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return {
      ok: false,
      code: "ERROR",
      message: "Could not update service vehicle rules.",
    };
  }
}

export async function deleteSiteServiceAction(id: string): Promise<Result> {
  try {
    const admin = await requireRole("ADMIN");
    const current = await getSiteServices(prisma);
    const next = current.filter((s) => s.id !== id);
    if (next.length === 0) {
      return {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "At least one service must remain active.",
      };
    }

    await saveSiteServices(prisma, next);
    await recordAuditLog(prisma, {
      actorId: admin.id,
      action: "SERVICE_DELETED",
      entityType: "SiteService",
      entityId: id,
    });

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/admin/services");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthError) {
      return { ok: false, code: err.code, message: err.message };
    }
    return { ok: false, code: "ERROR", message: "Could not delete service." };
  }
}
