import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = env.NEXT_PUBLIC_SITE_URL;
  const staticPaths = [
    "",
    "/vehicles",
    "/with-driver",
    "/self-drive",
    "/airport-transfers",
    "/wedding-events",
    "/how-it-works",
    "/faq",
    "/about",
    "/become-a-driver",
    "/terms",
    "/privacy",
    "/cancellation-policy",
  ];

  const entries: MetadataRoute.Sitemap = staticPaths.map((p) => ({
    url: `${baseUrl}${p}`,
    lastModified: new Date(),
    changeFrequency: p === "" || p === "/vehicles" ? "daily" : "monthly",
    priority: p === "" ? 1.0 : p === "/vehicles" ? 0.9 : 0.6,
  }));

  try {
    const vehicles = await prisma.vehicle.findMany({
      where: {
        isListed: true,
        driverProfile: { isRemoved: false, isProfileComplete: true },
      },
      include: {
        driverProfile: {
          include: {
            serviceCities: { include: { city: true } },
          },
        },
      },
    });

    const citySlugs = new Set<string>();
    const cityTypeCombos = new Set<string>();

    for (const v of vehicles) {
      entries.push({
        url: `${baseUrl}/vehicles/${v.slug}`,
        lastModified: v.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      });
      const typeSlug = v.vehicleType.toLowerCase().replace("_", "-");
      for (const sc of v.driverProfile.serviceCities) {
        if (!sc.city.isActive) continue;
        citySlugs.add(sc.city.slug);
        cityTypeCombos.add(`${sc.city.slug}/${typeSlug}`);
      }
    }

    for (const slug of citySlugs) {
      entries.push({
        url: `${baseUrl}/rentals/${slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.75,
      });
    }

    for (const combo of cityTypeCombos) {
      entries.push({
        url: `${baseUrl}/rentals/${combo}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  } catch {
    // Graceful fallback if DB is unavailable at build time
  }

  return entries;
}
