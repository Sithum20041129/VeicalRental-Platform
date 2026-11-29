import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Car,
  CheckCircle2,
  KeyRound,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { searchVehicles } from "@/server/services/catalog";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { Button } from "@/components/ui/button";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import type { VehicleType } from "@prisma/client";

export const revalidate = 600;

const VEHICLE_TYPES: Array<{ type: VehicleType; blurb: string }> = [
  { type: "COMPACT", blurb: "Easy city & coast driving" },
  { type: "SEDAN", blurb: "Comfort for 2–4 passengers" },
  { type: "SUV", blurb: "Hill country & family trips" },
  { type: "VAN", blurb: "Spacious 7–12 seat touring" },
  { type: "LUXURY", blurb: "Executive & VIP travel" },
  { type: "MINI_BUS", blurb: "Group tours & events" },
];

export default async function HomePage() {
  let featured = [] as Awaited<ReturnType<typeof searchVehicles>>["items"];
  let cities: Array<{ id: string; name: string; slug: string }> = [];

  try {
    const [catalog, activeCities] = await Promise.all([
      searchVehicles(prisma, { sort: "recommended", page: 1, pageSize: 6 }),
      prisma.city.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        take: 8,
        select: { id: true, name: true, slug: true },
      }),
    ]);
    featured = catalog.items;
    cities = activeCities;
  } catch {
    // Graceful render even before DB is seeded
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoRental",
    name: "RideFlow",
    url: env.NEXT_PUBLIC_SITE_URL,
    description:
      "Trusted vehicle rentals with professional drivers and self-drive options across Sri Lanka.",
    areaServed: "Sri Lanka",
    priceRange: "LKR 8,500 - LKR 45,000",
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero Section */}
      <section className="border-b border-border bg-gradient-to-b from-blue-50/70 via-white to-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3.5 py-1 text-xs font-semibold text-primary shadow-xs">
              <ShieldCheck className="h-4 w-4 text-cta" aria-hidden="true" />
              Verified Vehicles &amp; Drivers Across Sri Lanka
            </span>
            <h1 className="mt-4 font-heading text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
              Rent a car or hire a driver, in minutes
            </h1>
            <p className="mt-4 text-lg text-slate-600">
              Browse real vehicles with upfront LKR pricing, check your exact route
              and dates, and book with instant confirmation.
            </p>
          </div>

          {/* Two-card Service Choice (§8.4) */}
          <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-2">
            <Link
              href="/vehicles?serviceType=WITH_DRIVER"
              className="group flex flex-col justify-between rounded-2xl border-2 border-primary/20 bg-white p-6 shadow-sm transition-all hover:border-primary hover:shadow-md"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-primary">
                  <UserCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-heading text-xl font-bold text-ink">
                  With a professional driver
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Sit back and relax with an experienced, vetted chauffeur who knows
                  every route.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary group-hover:gap-2.5 transition-all">
                Browse chauffeur vehicles
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>

            <Link
              href="/vehicles?serviceType=WITHOUT_DRIVER"
              className="group flex flex-col justify-between rounded-2xl border-2 border-cta/25 bg-white p-6 shadow-sm transition-all hover:border-cta hover:shadow-md"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-cta">
                  <KeyRound className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 font-heading text-xl font-bold text-ink">
                  Drive it myself
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  Full privacy and flexibility for your own schedule. Driving licence
                  verified before pickup.
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-cta group-hover:gap-2.5 transition-all">
                Browse self-drive cars
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </div>

          {/* Vehicle Type Strip */}
          <div className="mx-auto mt-10 max-w-6xl">
            <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-500">
              Browse by vehicle type
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {VEHICLE_TYPES.map((vt) => (
                <Link
                  key={vt.type}
                  href={`/vehicles?vehicleType=${vt.type}`}
                  className="flex flex-col items-center rounded-xl border border-border bg-white p-3.5 text-center shadow-xs transition-all hover:border-primary hover:bg-blue-50/30"
                >
                  <Car className="h-5 w-5 text-primary" aria-hidden="true" />
                  <span className="mt-1.5 text-sm font-bold text-ink">
                    {VEHICLE_TYPE_LABELS[vt.type]}
                  </span>
                  <span className="mt-0.5 text-[11px] text-slate-500">
                    {vt.blurb}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Vehicles (Browse-First CAT-01) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
              Featured vehicles ready to book
            </h2>
            <p className="mt-1 text-slate-600">
              Pick a vehicle to check availability and see your exact total price.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/vehicles">
              View all vehicles
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {featured.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-border bg-white p-8 text-center text-slate-600">
            Vehicles are being prepared. Check back shortly!
          </div>
        )}
      </section>

      {/* How It Works (3 steps) */}
      <section className="border-y border-border bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
              How RideFlow works
            </h2>
            <p className="mt-1 text-slate-600">
              Three simple steps — no hidden fees, no waiting for quotes.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
                1
              </span>
              <h3 className="mt-4 font-heading text-lg font-bold text-ink">
                Choose your vehicle &amp; service
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Browse cars, SUVs, vans, and luxury rides. Decide whether you want to
                drive yourself or travel with a professional driver.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
                2
              </span>
              <h3 className="mt-4 font-heading text-lg font-bold text-ink">
                Check your route &amp; exact price
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Enter your pickup city, drop-off city, and dates. If a vehicle
                doesn&apos;t cover your trip, we explain why and show matching alternatives.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cta text-base font-bold text-white">
                3
              </span>
              <h3 className="mt-4 font-heading text-lg font-bold text-ink">
                Confirm instantly, pay at pickup
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Lock in your vehicle immediately with zero double-booking risk and
                receive your confirmation number right away.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Cities */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-center">
          <div className="space-y-4">
            <h2 className="font-heading text-2xl font-bold text-ink sm:text-3xl">
              Why travellers trust RideFlow
            </h2>
            <ul className="space-y-3 text-slate-700">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-cta" />
                <span>
                  <strong>Company-vetted drivers:</strong> Every driver is verified
                  and approved by our team before their vehicle goes live.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <span>
                  <strong>Guaranteed availability:</strong> Real-time conflict
                  protection prevents double bookings at the database level.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <span>
                  <strong>Smart daily cap pricing:</strong> If extra hours cost more
                  than a day rate, we automatically cap it at the day rate.
                </span>
              </li>
            </ul>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button asChild variant="cta">
                <Link href="/vehicles">Start browsing</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/become-a-driver">List your vehicle</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
            <h3 className="font-heading text-lg font-bold text-ink">
              Popular rental destinations
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Explore vehicles operating in Sri Lanka&apos;s top cities.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-2">
              {cities.map((c) => (
                <Link
                  key={c.id}
                  href={`/rentals/${c.slug}`}
                  className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-ink hover:border-primary hover:text-primary"
                >
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{c.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
