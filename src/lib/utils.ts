import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { VehicleType } from "@prisma/client";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  COMPACT: "Compact",
  SEDAN: "Sedan",
  SUV: "SUV",
  VAN: "Van",
  LUXURY: "Luxury",
  MINI_BUS: "Mini Bus",
};

export function formatVehicleType(type: VehicleType): string {
  return VEHICLE_TYPE_LABELS[type] ?? type;
}
