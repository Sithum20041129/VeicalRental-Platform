import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { searchVehicles } from "@/server/services/catalog";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import type { VehicleType } from "@prisma/client";

export const revalidate = 600;

function parseVehicleTypeSlug(slug: string): VehicleType | null {
  const normalized = slug.toUpperCase().replace("-", "_");
  if (normalized in VEHICLE_TYPE_LABELS) {
    return normalized as VehicleType;
  }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string; vehicleType: string }>;
}): Promise<Metadata> {
  const { city: citySlug, vehicleType: typeSlug } = await params;
  const city = await prisma.city.findUnique({ where: { slug: citySlug } });
  const vt = parseVehicleTypeSlug(typeSlug);
  if (!city || !vt) return { title: "Rentals" };

  const label = VEHICLE_TYPE_LABELS[vt];
  return {
    title: `${label} Rentals in ${city.name}`,
    description: `Compare and book ${label.toLowerCase()} vehicles in ${city.name}, Sri Lanka with transparent LKR rates and instant confirmation.`,
    alternates: { canonical: `/rentals/${city.slug}/${typeSlug}` },
  };
}

export default async function CityVehicleTypeLandingPage({
  params,
}: {
  params: Promise<{ city: string; vehicleType: string }>;
}) {
  const { city: citySlug, vehicleType: typeSlug } = await params;
  const city = await prisma.city.findUnique({ where: { slug: citySlug } });
  const vt = parseVehicleTypeSlug(typeSlug);
  if (!city || !city.isActive || !vt) notFound();

  const catalog = await searchVehicles(prisma, {
    cityId: city.id,
    vehicleType: vt,
    page: 1,
    pageSize: 24,
  });

  if (catalog.total === 0) notFound();

  const label = VEHICLE_TYPE_LABELS[vt];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-4 text-sm text-slate-600">
        <Link href={`/rentals/${city.slug}`} className="hover:text-primary">
          ← All vehicles in {city.name}
        </Link>
      </div>
      <h1 className="font-heading text-3xl font-extrabold text-ink">
        {label} rentals in {city.name}
      </h1>
      <p className="mt-2 text-slate-600">
        {catalog.total} verified {label.toLowerCase()} option
        {catalog.total === 1 ? "" : "s"} serving {city.name}.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {catalog.items.map((v) => (
          <VehicleCard key={v.id} vehicle={v} />
        ))}
      </div>
    </div>
  );
}
