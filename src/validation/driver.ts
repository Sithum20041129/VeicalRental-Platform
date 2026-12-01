import { z } from "zod";
import { OfferedService, ServiceType, VehicleType } from "@prisma/client";

export const onboardingStep1Schema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Display name must be at least 2 characters")
    .max(80),
  age: z.coerce
    .number()
    .int()
    .min(18, "You must be at least 18 years old")
    .max(80, "Age must be 80 or under"),
  yearsExperience: z.coerce
    .number()
    .int()
    .min(0, "Experience cannot be negative")
    .max(60, "Please enter a valid number of years"),
  bio: z
    .string()
    .trim()
    .min(20, "Tell customers a little about yourself (at least 20 characters)")
    .max(1000),
  photoUrl: z.string().trim().min(1, "Please upload a profile photo"),
});

export const onboardingStep2Schema = z.object({
  homeCityId: z.string().min(1, "Please select your home city"),
  serviceCityIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one operating city"),
  offeredService: z.nativeEnum(OfferedService),
});

export const driverProfileEditSchema = z.object({
  homeCityId: z.string().min(1, "Please select your home city"),
  serviceCityIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one operating city"),
});

export const onboardingStep3Schema = z.object({
  make: z.string().trim().min(2, "Enter the vehicle make").max(50),
  model: z.string().trim().min(1, "Enter the vehicle model").max(60),
  year: z.coerce
    .number()
    .int()
    .min(1990, "Year must be 1990 or newer")
    .max(new Date().getFullYear() + 1),
  vehicleType: z.nativeEnum(VehicleType),
  licensePlate: z
    .string()
    .trim()
    .min(3, "Enter a valid licence plate")
    .max(20),
  seats: z.coerce.number().int().min(2, "At least 2 seats").max(60),
  transmission: z.enum(["Automatic", "Manual"]),
  hasAC: z.boolean(),
  kmPerLiter: z.coerce.number().min(2).max(60),
  description: z
    .string()
    .trim()
    .min(20, "Add a clear vehicle description (at least 20 characters)")
    .max(2000),
  conditions: z
    .string()
    .trim()
    .min(10, "Add rental conditions for customers")
    .max(1500),
  photos: z
    .array(z.string().min(1))
    .min(4, "Please upload at least 4 photos (front, back, side, interior)")
    .max(12, "Maximum 12 photos allowed"),
});

export const onboardingStep4Schema = z.object({
  mode: z.enum(["standard", "custom"]),
  requests: z
    .array(
      z.object({
        serviceType: z.nativeEnum(ServiceType),
        hourlyRate: z.coerce.number().positive("Hourly rate must be positive"),
        dailyRate: z.coerce.number().positive("Daily rate must be positive"),
      })
    )
    .optional(),
});

export const blockOutSchema = z.object({
  startTime: z.string().min(1, "Select start date and time"),
  endTime: z.string().min(1, "Select end date and time"),
  reason: z.string().trim().max(200).optional(),
});

export const pricingRequestSchema = z.object({
  vehicleId: z.string().min(1),
  serviceType: z.nativeEnum(ServiceType),
  hourlyRate: z.coerce.number().positive("Hourly rate must be greater than 0"),
  dailyRate: z.coerce.number().positive("Daily rate must be greater than 0"),
});

export const driverVehicleSchema = onboardingStep3Schema.extend({
  serviceTypes: z
    .array(z.nativeEnum(ServiceType))
    .min(1, "Select at least one service for this vehicle"),
});
