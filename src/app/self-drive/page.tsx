import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { searchVehicles } from "@/server/services/catalog";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { Button } from "@/components/ui/button";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Self-Drive Car & SUV Rentals",
  description:
    "Drive yourself across Sri Lanka in well-maintained sedans, compacts, and SUVs. Verify your driving licence and confirm in minutes.",
  alternates: { canonical: "/self-drive" },
};

export default async function SelfDrivePage() {
  let items = [] as Awaited<ReturnType<typeof searchVehicles>>["items"];
  try {
    const catalog = await searchVehicles(prisma, {
      serviceType: "WITHOUT_DRIVER",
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
              Self-Drive Rentals · Days &amp; Hours (Daily Cap)
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Self-Drive Vehicle Rentals
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              Enjoy full flexibility at your own pace. Upload your driving
              licence once in your account and confirm any eligible self-drive
              vehicle.
            </p>
            <Button asChild variant="cta" className="mt-5">
              <Link href="/vehicles?serviceType=WITHOUT_DRIVER">
                Filter all self-drive vehicles
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((v) => (
            <VehicleCard
              key={v.id}
              vehicle={v}
              querySuffix="?serviceType=WITHOUT_DRIVER"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
