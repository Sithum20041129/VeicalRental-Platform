import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  Car,
  CheckCircle2,
  MapPin,
  Receipt,
  ShieldCheck,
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
  { type: "COMPACT", blurb: "City & coast" },
  { type: "SEDAN", blurb: "2–4 passengers" },
  { type: "SUV", blurb: "Hill country" },
  { type: "VAN", blurb: "7–12 seats" },
  { type: "LUXURY", blurb: "Executive travel" },
  { type: "MINI_BUS", blurb: "Group tours" },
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
      <section className="relative overflow-hidden border-b border-border bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/hero-fleet.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-surface/95 via-surface/80 to-surface/40"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left: Headline & Primary Actions */}
            <div className="lg:col-span-7">
              <h1 className="text-4xl font-medium leading-[1.06] tracking-[-0.025em] text-ink sm:text-5xl lg:text-[56px]">
                Vehicles across Sri Lanka, with a driver or on your own
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-7 text-ink-secondary">
                Check route coverage, compare upfront LKR daily rates, and lock in
                your dates with instant confirmation.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild variant="cta" size="lg">
                  <Link href="/vehicles?serviceType=WITH_DRIVER">
                    Browse with a driver
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/vehicles?serviceType=WITHOUT_DRIVER">
                    Self-drive rentals
                  </Link>
                </Button>
              </div>

              {/* Vehicle Type Strip */}
              <div className="mt-12 border-t border-border pt-6">
                <p className="text-sm font-medium text-ink-secondary">
                  Browse by vehicle type
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {VEHICLE_TYPES.map((vt) => (
                    <Link
                      key={vt.type}
                      href={`/vehicles?vehicleType=${vt.type}`}
                      className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 transition-colors duration-150 ease-smooth hover:border-ink/25 hover:bg-raised"
                    >
                      <Car
                        className="h-4 w-4 shrink-0 text-ink-muted"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-ink">
                          {VEHICLE_TYPE_LABELS[vt.type]}
                        </div>
                        <div className="truncate text-xs text-ink-muted">
                          {vt.blurb}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Route & Fare Preview Moment */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_8px_24px_rgba(31,27,22,0.06)]">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <span className="text-sm font-medium text-ink">
                    Sample route estimate
                  </span>
                  <span className="font-mono text-xs text-ink-muted">
                    With driver · 3 days
                  </span>
                </div>

                {/* Signature Route Line */}
                <div className="mt-5 flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                    <span className="text-base font-medium text-ink">Colombo</span>
                  </div>
                  <div className="flex-1 border-t border-dashed border-ink-muted/50" />
                  <span className="font-mono text-xs text-ink-muted">115 km</span>
                  <div className="flex-1 border-t border-dashed border-ink-muted/50" />
                  <div className="flex items-center gap-2">
                    <span className="text-base font-medium text-ink">Kandy</span>
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-primary bg-card" />
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-ink-secondary">Sedan · 4 seats · AC</span>
                    <span className="font-mono text-xs text-ink-muted">LKR</span>
                  </div>
                  <div className="mt-3 space-y-2 border-t border-border pt-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-ink-secondary">3 days × 12,500</span>
                      <span className="font-mono tabular-nums text-ink">37,500</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ink-secondary">Chauffeur &amp; route cover</span>
                      <span className="font-mono tabular-nums text-ink">4,500</span>
                    </div>
                    <div className="flex items-center justify-between border-t border-border pt-2 font-medium">
                      <span className="text-ink">Total due at pickup</span>
                      <span className="font-mono text-base tabular-nums text-primary">
                        LKR 42,000
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-ink-muted">
                  <span>Instant booking confirmation</span>
                  <span>No hidden fees</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Vehicles */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-medium tracking-[-0.015em] text-ink sm:text-3xl">
              Featured vehicles ready to book
            </h2>
            <p className="mt-2 text-base text-ink-secondary">
              Pick a vehicle to check availability and see your exact total price.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/vehicles">
              View all vehicles
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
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
          <div className="mt-8 rounded-2xl border border-border bg-card p-8 text-center text-sm text-ink-secondary">
            Vehicles are being prepared. Check back shortly.
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="border-y border-border bg-card py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="text-2xl font-medium tracking-[-0.015em] text-ink sm:text-3xl">
              How RideFlow works
            </h2>
            <p className="mt-2 text-base text-ink-secondary">
              Three steps from route check to confirmed pickup.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <span className="font-mono text-sm font-medium text-primary">01</span>
              <h3 className="mt-4 text-lg font-medium text-ink">
                Choose your vehicle and service
              </h3>
              <p className="mt-2 text-sm text-ink-secondary">
                Browse cars, SUVs, vans, and coaches. Pick self-drive or travel with
                a vetted chauffeur.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6">
              <span className="font-mono text-sm font-medium text-primary">02</span>
              <h3 className="mt-4 text-lg font-medium text-ink">
                Check your route and exact price
              </h3>
              <p className="mt-2 text-sm text-ink-secondary">
                Enter your pickup city, drop-off city, and dates. If a vehicle does
                not cover your route, matching alternatives appear automatically.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6">
              <span className="font-mono text-sm font-medium text-primary">03</span>
              <h3 className="mt-4 text-lg font-medium text-ink">
                Confirm instantly, pay at pickup
              </h3>
              <p className="mt-2 text-sm text-ink-secondary">
                Lock in your vehicle immediately with database-level conflict
                protection and receive your confirmation number right away.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Destinations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-center">
          <div className="space-y-5">
            <h2 className="text-2xl font-medium tracking-[-0.015em] text-ink sm:text-3xl">
              Why travellers book with RideFlow
            </h2>
            <ul className="space-y-4 text-sm text-ink-secondary">
              <li className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-medium text-ink">Company-vetted drivers</strong>{" "}
                  — Every driver and vehicle is reviewed by our team before going live.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CalendarCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-medium text-ink">Guaranteed availability</strong>{" "}
                  — Real-time conflict checks prevent double bookings.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Receipt
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-medium text-ink">Daily rate cap</strong>{" "}
                  — Extra hours automatically cap at the daily rate when that costs less.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span>
                  <strong className="font-medium text-ink">Upfront LKR pricing</strong>{" "}
                  — See your full breakdown before you confirm.
                </span>
              </li>
            </ul>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild variant="cta">
                <Link href="/vehicles">Start browsing</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/become-a-driver">List your vehicle</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-[0_1px_2px_rgba(31,27,22,0.05)]">
            <h3 className="text-lg font-medium text-ink">
              Popular rental destinations
            </h3>
            <p className="mt-1 text-sm text-ink-secondary">
              Explore vehicles operating in Sri Lanka&apos;s main cities.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {cities.map((c) => (
                <Link
                  key={c.id}
                  href={`/rentals/${c.slug}`}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:border-ink/25 hover:bg-raised"
                >
                  <MapPin
                    className="h-4 w-4 shrink-0 text-ink-muted"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="truncate">{c.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
