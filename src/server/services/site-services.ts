import type { DbClient } from "./settings";

export interface SiteService {
  id: string;
  title: string;
  description: string;
  href: string;
  isActive: boolean;
}

export const SITE_SERVICES_KEY = "siteServices";

export const DEFAULT_SITE_SERVICES: SiteService[] = [
  {
    id: "rent-cars",
    title: "Rent cars",
    description: "Self-drive rentals on your schedule",
    href: "/self-drive",
    isActive: true,
  },
  {
    id: "with-driver",
    title: "With driver",
    description: "Travel with a vetted chauffeur",
    href: "/with-driver",
    isActive: true,
  },
  {
    id: "become-a-driver",
    title: "Become a driver",
    description: "List your vehicle on RideFlow",
    href: "/become-a-driver",
    isActive: true,
  },
  {
    id: "all-vehicles",
    title: "All vehicles",
    description: "Browse every available model",
    href: "/vehicles",
    isActive: true,
  },
];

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
      items.push({
        id: obj.id,
        title: obj.title,
        description: obj.description,
        href: obj.href,
        isActive: obj.isActive !== false,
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
