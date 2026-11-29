import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { searchVehicles } from "@/server/services/catalog";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import type { VehicleType } from "@prisma/client";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = await prisma.city.findUnique({ where: { slug: citySlug } });
  if (!city) return { title: "City Rentals" };

  return {
    title: `Vehicle Rentals in ${city.name}`,
    description: `Rent verified cars, SUVs, vans, and chauffeur-driven vehicles in ${city.name}, Sri Lanka. Instant confirmation and transparent LKR pricing.`,
    alternates: { canonical: `/rentals/${city.slug}` },
  };
}

export default async function CityLandingPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city: citySlug } = await params;
  const city = await prisma.city.findUnique({ where: { slug: citySlug } });
  if (!city || !city.isActive) notFound();

  const catalog = await searchVehicles(prisma, {
    cityId: city.id,
    page: 1,
    pageSize: 24,
  });

  if (catalog.total === 0) notFound();

  const availableTypes = Array.from(
    new Set(catalog.items.map((v) => v.vehicleType))
  ) as VehicleType[];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `Can I hire a vehicle with a driver in ${city.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Yes, RideFlow has verified chauffeurs operating in ${city.name} for city trips, airport transfers, and island-wide tours.`,
        },
      },
      {
        "@type": "Question",
        name: `What do I need for self-drive rentals in ${city.name}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: "Verify your email and upload your valid driving licence before confirming a self-drive vehicle.",
        },
      },
    ],
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: env.NEXT_PUBLIC_SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: `Rentals in ${city.name}`,
        item: `${env.NEXT_PUBLIC_SITE_URL}/rentals/${city.slug}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="max-w-3xl">
        <h1 className="font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          Vehicle rentals in {city.name}
        </h1>
        <p className="mt-3 text-slate-600">
          Explore {catalog.total} verified vehicle{catalog.total === 1 ? "" : "s"}{" "}
          available for pickup and drop-off in {city.name} ({city.region ?? "Sri Lanka"}
          ). Travel with a professional driver or choose self-drive.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {availableTypes.map((vt) => (
            <Link
              key={vt}
              href={`/rentals/${city.slug}/${vt.toLowerCase().replace("_", "-")}`}
              className="rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-primary hover:text-primary"
            >
              {VEHICLE_TYPE_LABELS[vt]} in {city.name}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {catalog.items.map((v) => (
          <VehicleCard key={v.id} vehicle={v} />
        ))}
      </div>

      <section className="mt-14 rounded-2xl border border-border bg-white p-6">
        <h2 className="font-heading text-xl font-bold text-ink">
          Frequently asked questions about renting in {city.name}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-ink">
              Can I travel from {city.name} to another city?
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Yes! On any vehicle detail page, select your start city and end city
              to verify instantly whether that driver covers both destinations.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-ink">How is pricing calculated?</h3>
            <p className="mt-1 text-sm text-slate-600">
              Rates are shown in LKR per hour and per day. If extra hours exceed a
              daily rate, our smart cap automatically bills them as 1 full day.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
