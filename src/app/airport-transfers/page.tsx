import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { searchVehicles } from "@/server/services/catalog";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { Button } from "@/components/ui/button";
import { PLATFORM_SERVICES } from "@/lib/services-catalog";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Private Airport Transfers in Sri Lanka",
  description:
    "Book private Colombo (CMB) and Mattala airport pickups and drop-offs with transparent base fee plus per-km pricing and instant confirmation.",
  alternates: { canonical: "/airport-transfers" },
};

export default async function AirportTransfersPage() {
  const def = PLATFORM_SERVICES.AIRPORT_TRANSFER;
  let items = [] as Awaited<ReturnType<typeof searchVehicles>>["items"];
  try {
    const catalog = await searchVehicles(prisma, {
      serviceType: "AIRPORT_TRANSFER",
      page: 1,
      pageSize: 12,
    });
    items = catalog.items;
  } catch {
    // Graceful fallback before DB migration/seed
  }

  return (
    <div className="bg-surface">
      <section className="border-b border-white/10 bg-charcoal py-10 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              {def.pricingModelName}
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {def.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {def.description}. {def.pricingFormulaDescription}
            </p>
            <Button asChild variant="cta" className="mt-5">
              <Link href="/vehicles?serviceType=AIRPORT_TRANSFER">
                Filter all airport transfer vehicles
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {items.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((v) => (
              <VehicleCard
                key={v.id}
                vehicle={v}
                querySuffix="?serviceType=AIRPORT_TRANSFER"
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-ink-secondary">
            No vehicles are listed for airport transfers yet. Browse all
            vehicles to check other available services.
          </div>
        )}
      </div>
    </div>
  );
}
