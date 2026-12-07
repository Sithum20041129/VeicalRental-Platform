import type { Prisma, PrismaClient } from "@prisma/client";
import { getOrSetCache, invalidateCache } from "@/lib/ttl-cache";

export type DbClient = PrismaClient | Prisma.TransactionClient;

const SETTINGS_CACHE_KEY = "app:settings";
const SETTINGS_TTL_MS = 60_000;

export interface AppSettings {
  bufferHours: number;
  minLeadTimeHours: number;
  maxTripDays: number;
  cancellationWindowHours: number;
  commissionRate: number;
  currency: string;
  timezone: string;
  requireLicenseForSelfDrive: boolean;
  guardrailPercent: number;
  contactEmail: string;
  contactPhone: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  bufferHours: 2,
  minLeadTimeHours: 2,
  maxTripDays: 30,
  cancellationWindowHours: 24,
  commissionRate: 0,
  currency: "LKR",
  timezone: "Asia/Colombo",
  requireLicenseForSelfDrive: true,
  guardrailPercent: 50,
  contactEmail: "bookings@rideflow.lk",
  contactPhone: "+94 11 234 5678",
};

function parseSettingValue<K extends keyof AppSettings>(
  key: K,
  raw: unknown,
  fallback: AppSettings[K]
): AppSettings[K] {
  if (raw === undefined || raw === null) return fallback;
  if (typeof fallback === "number") {
    const n = Number(raw);
    return (Number.isFinite(n) ? n : fallback) as AppSettings[K];
  }
  if (typeof fallback === "boolean") {
    if (typeof raw === "boolean") return raw as AppSettings[K];
    if (raw === "true") return true as AppSettings[K];
    if (raw === "false") return false as AppSettings[K];
    return fallback;
  }
  if (typeof fallback === "string") {
    return String(raw) as AppSettings[K];
  }
  return fallback;
}

export async function getSettings(db: DbClient): Promise<AppSettings> {
  return getOrSetCache(SETTINGS_CACHE_KEY, SETTINGS_TTL_MS, async () => {
    const rows = await db.setting.findMany();
    const map = new Map<string, unknown>();
    for (const row of rows) {
      map.set(row.key, row.value);
    }

    return {
      bufferHours: parseSettingValue(
        "bufferHours",
        map.get("bufferHours"),
        DEFAULT_SETTINGS.bufferHours
      ),
      minLeadTimeHours: parseSettingValue(
        "minLeadTimeHours",
        map.get("minLeadTimeHours"),
        DEFAULT_SETTINGS.minLeadTimeHours
      ),
      maxTripDays: parseSettingValue(
        "maxTripDays",
        map.get("maxTripDays"),
        DEFAULT_SETTINGS.maxTripDays
      ),
      cancellationWindowHours: parseSettingValue(
        "cancellationWindowHours",
        map.get("cancellationWindowHours"),
        DEFAULT_SETTINGS.cancellationWindowHours
      ),
      commissionRate: parseSettingValue(
        "commissionRate",
        map.get("commissionRate"),
        DEFAULT_SETTINGS.commissionRate
      ),
      currency: parseSettingValue(
        "currency",
        map.get("currency"),
        DEFAULT_SETTINGS.currency
      ),
      timezone: parseSettingValue(
        "timezone",
        map.get("timezone"),
        DEFAULT_SETTINGS.timezone
      ),
      requireLicenseForSelfDrive: parseSettingValue(
        "requireLicenseForSelfDrive",
        map.get("requireLicenseForSelfDrive"),
        DEFAULT_SETTINGS.requireLicenseForSelfDrive
      ),
      guardrailPercent: parseSettingValue(
        "guardrailPercent",
        map.get("guardrailPercent"),
        DEFAULT_SETTINGS.guardrailPercent
      ),
      contactEmail: parseSettingValue(
        "contactEmail",
        map.get("contactEmail"),
        DEFAULT_SETTINGS.contactEmail
      ),
      contactPhone: parseSettingValue(
        "contactPhone",
        map.get("contactPhone"),
        DEFAULT_SETTINGS.contactPhone
      ),
    };
  });
}

export async function updateSettings(
  db: DbClient,
  values: Partial<AppSettings>
): Promise<AppSettings> {
  const entries = Object.entries(values) as Array<[keyof AppSettings, unknown]>;
  for (const [key, value] of entries) {
    if (value === undefined) continue;
    await db.setting.upsert({
      where: { key },
      update: { value: value as Prisma.InputJsonValue },
      create: { key, value: value as Prisma.InputJsonValue },
    });
  }
  invalidateCache(SETTINGS_CACHE_KEY);
  return getSettings(db);
}
