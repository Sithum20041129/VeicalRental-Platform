import type { OfferedService, ServiceType, VehicleType } from "@prisma/client";

export interface PlatformServiceDefinition {
  type: ServiceType;
  slug: string;
  title: string;
  shortLabel: string;
  description: string;
  href: string;
  pricingModelName: string;
  pricingFormulaDescription: string;
  primaryRateLabel: string; // Stored in `dailyRate`
  primaryRateUnit: string;
  secondaryRateLabel: string; // Stored in `hourlyRate`
  secondaryRateUnit: string;
  defaultAllowMultipleVehicles: boolean;
  requiresLicense: boolean;
}

export const ALL_SERVICE_TYPES: ServiceType[] = [
  "WITH_DRIVER",
  "WITHOUT_DRIVER",
  "AIRPORT_TRANSFER",
  "WEDDING_EVENT",
];

export const PLATFORM_SERVICES: Record<ServiceType, PlatformServiceDefinition> = {
  WITH_DRIVER: {
    type: "WITH_DRIVER",
    slug: "with-driver",
    title: "With driver",
    shortLabel: "With driver",
    description: "Chauffeur-driven trips across cities with a vetted driver",
    href: "/with-driver",
    pricingModelName: "Duration + road distance",
    pricingFormulaDescription:
      "Billed by days and hours (with daily cap) plus an inter-city distance allowance beyond 100 km/day.",
    primaryRateLabel: "Daily rate",
    primaryRateUnit: "/day",
    secondaryRateLabel: "Hourly rate",
    secondaryRateUnit: "/hr",
    defaultAllowMultipleVehicles: false,
    requiresLicense: false,
  },
  WITHOUT_DRIVER: {
    type: "WITHOUT_DRIVER",
    slug: "self-drive",
    title: "Rent a vehicle",
    shortLabel: "Self-drive",
    description: "Self-drive vehicle rentals billed by days and hours",
    href: "/self-drive",
    pricingModelName: "Days & hours (daily cap)",
    pricingFormulaDescription:
      "Billed by full 24-hour days plus extra hours; extra hours automatically cap at the daily rate.",
    primaryRateLabel: "Daily rate",
    primaryRateUnit: "/day",
    secondaryRateLabel: "Hourly rate",
    secondaryRateUnit: "/hr",
    defaultAllowMultipleVehicles: true,
    requiresLicense: true,
  },
  AIRPORT_TRANSFER: {
    type: "AIRPORT_TRANSFER",
    slug: "airport-transfers",
    title: "Airport transfers",
    shortLabel: "Airport transfer",
    description: "Private CMB / Mattala airport pickups and drop-offs with meet-and-greet",
    href: "/airport-transfers",
    pricingModelName: "Base transfer fee + distance (per km)",
    pricingFormulaDescription:
      "Fixed airport pickup & toll base fee plus a per-km rate calculated across the road distance between cities (min 25 km).",
    primaryRateLabel: "Base transfer fee",
    primaryRateUnit: " base",
    secondaryRateLabel: "Per-km rate",
    secondaryRateUnit: "/km",
    defaultAllowMultipleVehicles: false,
    requiresLicense: false,
  },
  WEDDING_EVENT: {
    type: "WEDDING_EVENT",
    slug: "wedding-events",
    title: "Wedding & event hire",
    shortLabel: "Wedding & event",
    description: "Uniformed chauffeur packages for weddings, homecomings, and VIP events",
    href: "/wedding-events",
    pricingModelName: "8-hour event package + overtime hour",
    pricingFormulaDescription:
      "Fixed 8-hour event package (includes chauffeur & basic ribbon styling) plus an hourly overtime rate beyond 8 hours.",
    primaryRateLabel: "8-hour package",
    primaryRateUnit: "/pkg",
    secondaryRateLabel: "Extra hour",
    secondaryRateUnit: "/extra hr",
    defaultAllowMultipleVehicles: false,
    requiresLicense: false,
  },
};

export const PLATFORM_SERVICES_LIST: PlatformServiceDefinition[] =
  ALL_SERVICE_TYPES.map((type) => PLATFORM_SERVICES[type]);

/**
 * Market-researched Sri Lanka average rates (USD base matching seed.ts).
 * Primary rate = dailyRate column; Secondary rate = hourlyRate column.
 */
export const DEFAULT_GLOBAL_RATES_USD: Array<{
  vehicleType: VehicleType;
  serviceType: ServiceType;
  hourly: string;
  daily: string;
}> = [
  // Self-drive (Hourly / Daily)
  { vehicleType: "COMPACT", serviceType: "WITHOUT_DRIVER", hourly: "3.50", daily: "30.00" },
  { vehicleType: "SEDAN", serviceType: "WITHOUT_DRIVER", hourly: "5.00", daily: "45.00" },
  { vehicleType: "SUV", serviceType: "WITHOUT_DRIVER", hourly: "8.00", daily: "75.00" },
  { vehicleType: "VAN", serviceType: "WITHOUT_DRIVER", hourly: "7.50", daily: "70.00" },
  { vehicleType: "LUXURY", serviceType: "WITHOUT_DRIVER", hourly: "15.00", daily: "140.00" },
  { vehicleType: "MINI_BUS", serviceType: "WITHOUT_DRIVER", hourly: "12.00", daily: "110.00" },

  // With Driver (Hourly / Daily)
  { vehicleType: "COMPACT", serviceType: "WITH_DRIVER", hourly: "5.00", daily: "45.00" },
  { vehicleType: "SEDAN", serviceType: "WITH_DRIVER", hourly: "7.00", daily: "65.00" },
  { vehicleType: "SUV", serviceType: "WITH_DRIVER", hourly: "10.00", daily: "95.00" },
  { vehicleType: "VAN", serviceType: "WITH_DRIVER", hourly: "9.00", daily: "85.00" },
  { vehicleType: "LUXURY", serviceType: "WITH_DRIVER", hourly: "18.00", daily: "170.00" },
  { vehicleType: "MINI_BUS", serviceType: "WITH_DRIVER", hourly: "15.00", daily: "140.00" },

  // Airport Transfers (Per-km in hourlyRate / Base Transfer Fee in dailyRate)
  { vehicleType: "COMPACT", serviceType: "AIRPORT_TRANSFER", hourly: "0.30", daily: "15.00" },
  { vehicleType: "SEDAN", serviceType: "AIRPORT_TRANSFER", hourly: "0.35", daily: "18.00" },
  { vehicleType: "SUV", serviceType: "AIRPORT_TRANSFER", hourly: "0.42", daily: "22.00" },
  { vehicleType: "VAN", serviceType: "AIRPORT_TRANSFER", hourly: "0.45", daily: "24.00" },
  { vehicleType: "LUXURY", serviceType: "AIRPORT_TRANSFER", hourly: "0.75", daily: "40.00" },
  { vehicleType: "MINI_BUS", serviceType: "AIRPORT_TRANSFER", hourly: "0.65", daily: "35.00" },

  // Wedding & Event Hire (Extra-hour overtime in hourlyRate / 8-hour package in dailyRate)
  { vehicleType: "COMPACT", serviceType: "WEDDING_EVENT", hourly: "8.00", daily: "55.00" },
  { vehicleType: "SEDAN", serviceType: "WEDDING_EVENT", hourly: "14.00", daily: "95.00" },
  { vehicleType: "SUV", serviceType: "WEDDING_EVENT", hourly: "18.00", daily: "120.00" },
  { vehicleType: "VAN", serviceType: "WEDDING_EVENT", hourly: "15.00", daily: "100.00" },
  { vehicleType: "LUXURY", serviceType: "WEDDING_EVENT", hourly: "30.00", daily: "220.00" },
  { vehicleType: "MINI_BUS", serviceType: "WEDDING_EVENT", hourly: "22.00", daily: "160.00" },
];

export function formatServiceTypeLabel(serviceType: ServiceType): string {
  return PLATFORM_SERVICES[serviceType]?.shortLabel ?? serviceType;
}

export function getVehicleServiceTypes(vehicle: {
  serviceTypes?: ServiceType[] | null;
  offeredService: OfferedService;
}): ServiceType[] {
  if (vehicle.serviceTypes && vehicle.serviceTypes.length > 0) {
    return vehicle.serviceTypes;
  }
  if (vehicle.offeredService === "BOTH") {
    return ["WITH_DRIVER", "WITHOUT_DRIVER"];
  }
  return [vehicle.offeredService];
}

export function deriveOfferedServiceFromTypes(
  serviceTypes: ServiceType[]
): OfferedService {
  const hasSelfDrive = serviceTypes.includes("WITHOUT_DRIVER");
  const hasDriverService = serviceTypes.some((s) => s !== "WITHOUT_DRIVER");
  if (hasSelfDrive && hasDriverService) return "BOTH";
  if (hasSelfDrive) return "WITHOUT_DRIVER";
  return "WITH_DRIVER";
}
