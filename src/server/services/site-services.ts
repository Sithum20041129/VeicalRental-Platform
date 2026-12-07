import type { ServiceType } from "@prisma/client";
import {
  ALL_SERVICE_TYPES,
  PLATFORM_SERVICES_LIST,
} from "@/lib/services-catalog";
import { getOrSetCache, invalidateCache } from "@/lib/ttl-cache";
import type { DbClient } from "./settings";
import {
  DEFAULT_SERVICE_VEHICLE_POLICY,
  type ServiceVehiclePolicy,
} from "./service-policy";

export interface SiteService {
  id: string;
  type: ServiceType;
  title: string;
  description: string;
  href: string;
  isActive: boolean;
  allowMultipleVehicles: boolean;
  pricingModelName: string;
  pricingFormulaDescription: string;
}

export const SERVICE_VEHICLE_POLICY_KEY = "serviceVehiclePolicy";

export const DEFAULT_SITE_SERVICES: SiteService[] = PLATFORM_SERVICES_LIST.map(
  (def) => ({
    id: def.slug,
    type: def.type,
    title: def.title,
    description: def.description,
    href: def.href,
    isActive: true,
    allowMultipleVehicles: def.defaultAllowMultipleVehicles,
    pricingModelName: def.pricingModelName,
    pricingFormulaDescription: def.pricingFormulaDescription,
  })
);

const SERVICE_POLICY_CACHE_KEY = "app:service-policy";
const SERVICE_POLICY_TTL_MS = 60_000;

export async function getServiceVehiclePolicy(
  db: DbClient
): Promise<ServiceVehiclePolicy> {
  return getOrSetCache(
    SERVICE_POLICY_CACHE_KEY,
    SERVICE_POLICY_TTL_MS,
    async () => {
      try {
        const row = await db.setting.findUnique({
          where: { key: SERVICE_VEHICLE_POLICY_KEY },
        });
        if (row?.value && typeof row.value === "object") {
          const obj = row.value as Record<string, unknown>;
          const result = { ...DEFAULT_SERVICE_VEHICLE_POLICY };
          for (const st of ALL_SERVICE_TYPES) {
            if (typeof obj[st] === "boolean") {
              result[st] = obj[st] as boolean;
            }
          }
          return result;
        }
        return { ...DEFAULT_SERVICE_VEHICLE_POLICY };
      } catch {
        return { ...DEFAULT_SERVICE_VEHICLE_POLICY };
      }
    }
  );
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
  invalidateCache(SERVICE_POLICY_CACHE_KEY);
  return policy;
}

/**
 * Returns the code-defined platform services combined with the admin's
 * multi-vehicle policy settings.
 */
export async function getSiteServices(db: DbClient): Promise<SiteService[]> {
  const policy = await getServiceVehiclePolicy(db);
  return PLATFORM_SERVICES_LIST.map((def) => ({
    id: def.slug,
    type: def.type,
    title: def.title,
    description: def.description,
    href: def.href,
    isActive: true,
    allowMultipleVehicles: policy[def.type],
    pricingModelName: def.pricingModelName,
    pricingFormulaDescription: def.pricingFormulaDescription,
  }));
}
