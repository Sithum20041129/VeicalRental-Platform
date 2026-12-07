import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertCircle, ChevronRight } from "lucide-react";
import type { ServiceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { getCachedGlobalPricing } from "@/server/services/pricing";
import { getCachedActiveCities, searchVehicles } from "@/server/services/catalog";
import {
  ALL_SERVICE_TYPES,
  getVehicleServiceTypes,
} from "@/lib/services-catalog";
import { VehicleDetailClient } from "@/components/vehicle/vehicle-detail-client";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const getVehicleBySlug = cache(async (slug: string) => {
  return prisma.vehicle.findUnique({
    where: { slug },
    include: {
      pricing: {
        select: { serviceType: true, hourlyRate: true, dailyRate: true },
      },
      driverProfile: {
        include: {
          homeCity: true,
          serviceCities: { include: { city: true } },
        },
      },
    },
  });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await getVehicleBySlug(slug);

  if (
    !vehicle ||
    !vehicle.isListed ||
    vehicle.driverProfile.isRemoved ||
    !vehicle.driverProfile.isProfileComplete
  ) {
    return {
      title: "Vehicle No Longer Available",
      robots: { index: false, follow: false },
    };
  }

  const city = vehicle.driverProfile.homeCity?.name ?? "Sri Lanka";
  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model} in ${city}`;
  const description = `Rent a ${vehicle.year} ${vehicle.make} ${vehicle.model} (${vehicle.seats} seats) in ${city}. Instant confirmation and transparent LKR rates on RideFlow.`;

  return {
    title,
    description: description.slice(0, 155),
    alternates: { canonical: `/vehicles/${vehicle.slug}` },
    openGraph: {
      title,
      description: description.slice(0, 155),
      images: vehicle.photos[0] ? [{ url: vehicle.photos[0] }] : undefined,
    },
  };
}

export default async function VehicleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    serviceType?: string;
    startCityId?: string;
    endCityId?: string;
    startTime?: string;
    endTime?: string;
  }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const vehicle = await getVehicleBySlug(slug);

  if (!vehicle) {
    notFound();
  }

  // §5.8 & §10: Removed or unlisted vehicles return a helpful page with alternatives
  if (
    !vehicle.isListed ||
    vehicle.driverProfile.isRemoved ||
    !vehicle.driverProfile.isProfileComplete
  ) {
    const alternatives = await searchVehicles(prisma, {
      vehicleType: vehicle.vehicleType,
      page: 1,
      pageSize: 3,
    });
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-amber-300 bg-warning-bg p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 text-warning" />
            <div>
              <h1 className="font-heading text-2xl font-bold text-ink">
                This vehicle is no longer available
              </h1>
              <p className="mt-1 text-sm text-slate-700">
                The {vehicle.year} {vehicle.make} {vehicle.model} is currently
                unlisted. Here are similar vehicles available to book right now.
              </p>
              <Button asChild variant="primary" size="sm" className="mt-4">
                <Link href="/vehicles">Browse all vehicles</Link>
              </Button>
            </div>
          </div>
        </div>

        {alternatives.items.length > 0 && (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {alternatives.items.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const serviceTypes = getVehicleServiceTypes(vehicle);

  const [cities, settings, currentUser, globalRates] = await Promise.all([
    getCachedActiveCities(prisma),
    getSettings(prisma),
    getCurrentUser(),
    getCachedGlobalPricing(prisma),
  ]);

  const driverRateMap = new Map(
    vehicle.pricing.map((p) => [
      p.serviceType,
      {
        hourly: Number(Number(p.hourlyRate.toString()).toFixed(2)),
        daily: Number(Number(p.dailyRate.toString()).toFixed(2)),
      },
    ])
  );
  const globalRateMap = new Map(
    globalRates
      .filter((g) => g.vehicleType === vehicle.vehicleType)
      .map((g) => [
        g.serviceType,
        {
          hourly: Number(Number(g.hourlyRate).toFixed(2)),
          daily: Number(Number(g.dailyRate).toFixed(2)),
        },
      ])
  );

  const serviceRates = {} as Record<
    ServiceType,
    { hourly: number; daily: number } | null
  >;
  ALL_SERVICE_TYPES.forEach((st) => {
    if (!serviceTypes.includes(st)) {
      serviceRates[st] = null;
      return;
    }
    serviceRates[st] = driverRateMap.get(st) ?? globalRateMap.get(st) ?? null;
  });

  const operatingCities = vehicle.driverProfile.serviceCities
    .map((sc) => sc.city.name)
    .sort();
  const homeCityName = vehicle.driverProfile.homeCity?.name ?? "Sri Lanka";
  const lowestPrice = ALL_SERVICE_TYPES.map((st) => serviceRates[st]?.daily)
    .filter((n): n is number => typeof n === "number")
    .sort((a, b) => a - b)[0];

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
    description: vehicle.description,
    image: vehicle.photos,
    offers: lowestPrice
      ? {
          "@type": "Offer",
          priceCurrency: settings.currency,
          price: lowestPrice,
          availability: "https://schema.org/InStock",
          url: `${env.NEXT_PUBLIC_SITE_URL}/vehicles/${vehicle.slug}`,
        }
      : undefined,
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: env.NEXT_PUBLIC_SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Vehicles",
        item: `${env.NEXT_PUBLIC_SITE_URL}/vehicles`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
        item: `${env.NEXT_PUBLIC_SITE_URL}/vehicles/${vehicle.slug}`,
      },
    ],
  };

  const initialServiceType =
    sp.serviceType &&
    ALL_SERVICE_TYPES.includes(sp.serviceType as ServiceType)
      ? (sp.serviceType as ServiceType)
      : undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex items-center gap-1.5 text-sm text-slate-600"
      >
        <Link href="/" className="hover:text-primary">
          Home
        </Link>
        <ChevronRight className="h-4 w-4 text-slate-400" />
        <Link href="/vehicles" className="hover:text-primary">
          Vehicles
        </Link>
        <ChevronRight className="h-4 w-4 text-slate-400" />
        <span className="truncate font-semibold text-ink">
          {vehicle.year} {vehicle.make} {vehicle.model}
        </span>
      </nav>

      <VehicleDetailClient
        vehicle={{
          id: vehicle.id,
          slug: vehicle.slug,
          make: vehicle.make,
          model: vehicle.model,
          year: vehicle.year,
          vehicleType: vehicle.vehicleType,
          seats: vehicle.seats,
          transmission: vehicle.transmission,
          hasAC: vehicle.hasAC,
          kmPerLiter: vehicle.kmPerLiter,
          description: vehicle.description,
          conditions: vehicle.conditions,
          photos: vehicle.photos,
          offeredService: vehicle.offeredService,
          serviceTypes,
          serviceRates,
          currency: settings.currency,
          driver: {
            displayName: vehicle.driverProfile.displayName ?? "Verified Driver",
            age: vehicle.driverProfile.age,
            yearsExperience: vehicle.driverProfile.yearsExperience,
            bio: vehicle.driverProfile.bio,
            photoUrl: vehicle.driverProfile.photoUrl,
            homeCityName,
            operatingCities,
          },
        }}
        cities={cities}
        currentUser={
          currentUser
            ? {
                id: currentUser.id,
                emailVerifiedAt: currentUser.emailVerifiedAt
                  ? currentUser.emailVerifiedAt.toISOString()
                  : null,
                licenseNumber: currentUser.licenseNumber,
                licensePhotoUrl: currentUser.licensePhotoUrl,
              }
            : null
        }
        requireLicenseForSelfDrive={settings.requireLicenseForSelfDrive}
        initialTrip={{
          serviceType: initialServiceType,
          startCityId: sp.startCityId,
          endCityId: sp.endCityId,
          startTime: sp.startTime,
          endTime: sp.endTime,
        }}
      />
    </div>
  );
}
