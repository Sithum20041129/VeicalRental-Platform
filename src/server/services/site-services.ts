import type { DbClient } from "./settings";
import {
  DEFAULT_SERVICE_VEHICLE_POLICY,
  type ServiceVehiclePolicy,
} from "./service-policy";

export type BookingServiceMode = "WITH_DRIVER" | "WITHOUT_DRIVER" | "GENERAL";

export interface SiteService {
  id: string;
  title: string;
  description: string;
  href: string;
  isActive: boolean;
  serviceType: BookingServiceMode;
  allowMultipleVehicles: boolean;
}

export const SITE_SERVICES_KEY = "siteServices";
export const SERVICE_VEHICLE_POLICY_KEY = "serviceVehiclePolicy";

export const DEFAULT_SITE_SERVICES: SiteService[] = [
  {
    id: "rent-cars",
    title: "Rent cars",
    description: "Self-drive rentals on your schedule",
    href: "/self-drive",
    isActive: true,
    serviceType: "WITHOUT_DRIVER",
    allowMultipleVehicles: true,
  },
  {
    id: "with-driver",
    title: "With driver",
    description: "Travel with a vetted chauffeur",
    href: "/with-driver",
    isActive: true,
    serviceType: "WITH_DRIVER",
    allowMultipleVehicles: false,
  },
  {
    id: "become-a-driver",
    title: "Become a driver",
    description: "List your vehicle on RideFlow",
    href: "/become-a-driver",
    isActive: true,
    serviceType: "GENERAL",
    allowMultipleVehicles: true,
  },
  {
    id: "all-vehicles",
    title: "All vehicles",
    description: "Browse every available model",
    href: "/vehicles",
    isActive: true,
    serviceType: "GENERAL",
    allowMultipleVehicles: true,
  },
];

function inferServiceType(
  rawType: unknown,
  href: string,
  id: string
): BookingServiceMode {
  if (
    rawType === "WITH_DRIVER" ||
    rawType === "WITHOUT_DRIVER" ||
    rawType === "GENERAL"
  ) {
    return rawType;
  }
  if (href.includes("with-driver") || id.includes("with-driver")) {
    return "WITH_DRIVER";
  }
  if (
    href.includes("self-drive") ||
    href.includes("WITHOUT_DRIVER") ||
    id.includes("rent")
  ) {
    return "WITHOUT_DRIVER";
  }
  return "GENERAL";
}

function normalizeServices(raw: unknown): SiteService[] | null {
  if (!Array.isArray(raw)) return null;
  const items: SiteService[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    if (
      typeof obj.id === "string" &&
      typeof obj.title === "string" &&
      typeof obj.description === "string" &&
      typeof obj.href === "string"
    ) {
      const serviceType = inferServiceType(obj.serviceType, obj.href, obj.id);
      const allowMultipleVehicles =
        typeof obj.allowMultipleVehicles === "boolean"
          ? obj.allowMultipleVehicles
          : serviceType !== "WITH_DRIVER";
      items.push({
        id: obj.id,
        title: obj.title,
        description: obj.description,
        href: obj.href,
        isActive: obj.isActive !== false,
        serviceType,
        allowMultipleVehicles,
      });
    }
  }
  return items.length > 0 ? items : null;
}

export async function getSiteServices(db: DbClient): Promise<SiteService[]> {
  try {
    const row = await db.setting.findUnique({
      where: { key: SITE_SERVICES_KEY },
    });
    const parsed = normalizeServices(row?.value);
    return parsed ?? DEFAULT_SITE_SERVICES;
  } catch {
    return DEFAULT_SITE_SERVICES;
  }
}

export async function saveSiteServices(
  db: DbClient,
  services: SiteService[]
): Promise<SiteService[]> {
  await db.setting.upsert({
    where: { key: SITE_SERVICES_KEY },
    update: { value: services as never },
    create: { key: SITE_SERVICES_KEY, value: services as never },
  });
  return services;
}

export async function getServiceVehiclePolicy(
  db: DbClient
): Promise<ServiceVehiclePolicy> {
  try {
    const row = await db.setting.findUnique({
      where: { key: SERVICE_VEHICLE_POLICY_KEY },
    });
    if (row?.value && typeof row.value === "object") {
      const obj = row.value as Record<string, unknown>;
      return {
        WITH_DRIVER:
          typeof obj.WITH_DRIVER === "boolean"
            ? obj.WITH_DRIVER
            : DEFAULT_SERVICE_VEHICLE_POLICY.WITH_DRIVER,
        WITHOUT_DRIVER:
          typeof obj.WITHOUT_DRIVER === "boolean"
            ? obj.WITHOUT_DRIVER
            : DEFAULT_SERVICE_VEHICLE_POLICY.WITHOUT_DRIVER,
      };
    }
    return DEFAULT_SERVICE_VEHICLE_POLICY;
  } catch {
    return DEFAULT_SERVICE_VEHICLE_POLICY;
  }
}

export async function saveServiceVehiclePolicy(
  db: DbClient,
  policy: ServiceVehiclePolicy
): Promise<ServiceVehiclePolicy> {
  await db.setting.upsert({
    where: { key: SERVICE_VEHICLE_POLICY_KEY },
    update: { value: policy as never },
    create: { key: SERVICE_VEHICLE_POLICY_KEY, value: policy as never },
  });
  return policy;
}
