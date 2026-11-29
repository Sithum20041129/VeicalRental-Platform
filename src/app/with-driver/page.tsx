import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { searchVehicles } from "@/server/services/catalog";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { Button } from "@/components/ui/button";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Hire a Vehicle With a Professional Driver",
  description:
    "Travel safely across Sri Lanka with a vetted, experienced chauffeur. Transparent LKR pricing and instant booking confirmation.",
  alternates: { canonical: "/with-driver" },
};

export default async function WithDriverPage() {
  let items = [] as Awaited<ReturnType<typeof searchVehicles>>["items"];
  try {
    const catalog = await searchVehicles(prisma, {
      serviceType: "WITH_DRIVER",
      page: 1,
      pageSize: 12,
    });
    items = catalog.items;
  } catch {
    // Graceful fallback before DB migration/seed
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          Travel with a professional driver
        </h1>
        <p className="mt-3 text-slate-600">
          Sit back while our company-vetted chauffeurs handle the road across
          Colombo, Kandy, Galle, Ella, and beyond.
        </p>
        <Button asChild variant="primary" className="mt-5">
          <Link href="/vehicles?serviceType=WITH_DRIVER">
            Filter all chauffeur vehicles
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((v) => (
          <VehicleCard
            key={v.id}
            vehicle={v}
            querySuffix="?serviceType=WITH_DRIVER"
          />
        ))}
      </div>
    </div>
  );
}
