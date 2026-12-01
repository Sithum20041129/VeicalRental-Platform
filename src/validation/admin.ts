import { z } from "zod";
import { ServiceType, VehicleType } from "@prisma/client";

export const globalPricingRowSchema = z.object({
  vehicleType: z.nativeEnum(VehicleType),
  serviceType: z.nativeEnum(ServiceType),
  hourlyRate: z.coerce.number().positive("Hourly rate must be positive"),
  dailyRate: z.coerce.number().positive("Daily rate must be positive"),
});

export const globalPricingMatrixSchema = z.object({
  items: z.array(globalPricingRowSchema).min(1),
});

export const driverPricingSchema = z.object({
  vehicleId: z.string().min(1),
  serviceType: z.nativeEnum(ServiceType),
  hourlyRate: z.coerce.number().positive("Hourly rate must be positive"),
  dailyRate: z.coerce.number().positive("Daily rate must be positive"),
});

export const reviewPricingRequestSchema = z
  .object({
    requestId: z.string().min(1),
    decision: z.enum(["APPROVE", "EDIT_AND_APPROVE", "REJECT"]),
    hourlyRate: z.coerce.number().positive().optional(),
    dailyRate: z.coerce.number().positive().optional(),
    adminNote: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) =>
      data.decision !== "REJECT" ||
      (data.adminNote && data.adminNote.trim().length >= 3),
    {
      message: "Please provide a note explaining why the request was rejected",
      path: ["adminNote"],
    }
  );

export const adminCancelBookingSchema = z.object({
  bookingId: z.string().min(1),
  reason: z
    .string()
    .trim()
    .min(3, "A cancellation reason is mandatory")
    .max(500),
});

export const settingsUpdateSchema = z.object({
  bufferHours: z.coerce.number().int().min(0).max(48),
  minLeadTimeHours: z.coerce.number().int().min(0).max(72),
  maxTripDays: z.coerce.number().int().min(1).max(180),
  cancellationWindowHours: z.coerce.number().int().min(0).max(168),
  commissionRate: z.coerce.number().min(0).max(0.5),
  currency: z.string().trim().min(3).max(5),
  timezone: z.string().trim().min(3).max(60),
  requireLicenseForSelfDrive: z.boolean(),
  guardrailPercent: z.coerce.number().min(5).max(300),
  contactEmail: z.string().email(),
  contactPhone: z.string().trim().min(5).max(30),
});

export const citySchema = z.object({
  name: z.string().trim().min(2).max(60),
  region: z.string().trim().max(60).optional(),
  isActive: z.boolean().default(true),
});

export const siteServiceSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(40),
  description: z.string().trim().min(2, "Description is required").max(120),
  href: z
    .string()
    .trim()
    .min(1, "Link path is required")
    .max(120)
    .refine((val) => val.startsWith("/"), {
      message: "Link path must start with /",
    }),
  isActive: z.boolean().default(true),
  serviceType: z
    .enum(["WITH_DRIVER", "WITHOUT_DRIVER", "GENERAL"])
    .default("GENERAL"),
  allowMultipleVehicles: z.boolean().default(true),
});

export const serviceVehiclePolicySchema = z.object({
  WITH_DRIVER: z.boolean(),
  WITHOUT_DRIVER: z.boolean(),
});
