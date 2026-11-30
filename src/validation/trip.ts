import { z } from "zod";
import { ServiceType, VehicleType } from "@prisma/client";

export const tripCheckSchema = z.object({
  vehicleId: z.string().min(1, "Vehicle is required"),
  serviceType: z.nativeEnum(ServiceType),
  startCityId: z.string().min(1, "Please select a pickup city"),
  endCityId: z.string().min(1, "Please select a drop-off city"),
  startTime: z.string().min(1, "Please select a pickup date and time"),
  endTime: z.string().min(1, "Please select a return date and time"),
});

export const createBookingSchema = tripCheckSchema.extend({
  customerNote: z.string().trim().max(500).optional(),
  licenseNumber: z.string().trim().max(40).optional(),
  licensePhotoUrl: z.string().trim().optional(),
});

export const cancelBookingSchema = z.object({
  bookingId: z.string().min(1),
  reason: z.string().trim().max(500).optional(),
});

export const catalogFilterSchema = z.object({
  q: z.string().trim().max(100).optional(),
  vehicleType: z.nativeEnum(VehicleType).optional(),
  serviceType: z.nativeEnum(ServiceType).optional(),
  cityId: z.string().optional(),
  seats: z.coerce.number().int().min(1).max(60).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  sort: z
    .enum(["recommended", "price_asc", "price_desc", "newest"])
    .default("recommended"),
  page: z.coerce.number().int().min(1).default(1),
});

export type TripCheckInput = z.infer<typeof tripCheckSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type CatalogFilterInput = z.infer<typeof catalogFilterSchema>;
