import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CalendarCheck,
  Car,
  CheckCircle2,
  Clock,
  Headphones,
  KeyRound,
  MapPin,
  Receipt,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import type { VehicleType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { getCachedActiveCities, searchVehicles } from "@/server/services/catalog";
import { getCachedGlobalPricing } from "@/server/services/pricing";
import { getSettings } from "@/server/services/settings";
import { formatCurrency } from "@/lib/money";
import { HeroSearchBar } from "@/components/home/hero-search-bar";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { Button } from "@/components/ui/button";

export const revalidate = 600;

const RIDE_CATEGORIES: Array<{
  type: VehicleType;
  title: string;
  seats: string;
  bags: string;
  image: string;
  fallbackFrom: number;
}> = [
  {
    type: "COMPACT",
    title: "Economy Cars",
    seats: "4 Seats",
    bags: "2 Bags",
    image: "/images/redesign/cat-compact.jpg",
    fallbackFrom: 30,
  },
  {
    type: "SEDAN",
    title: "Sedans",
    seats: "4 Seats",
    bags: "3 Bags",
    image: "/images/redesign/cat-sedan.jpg",
    fallbackFrom: 45,
  },
  {
    type: "SUV",
    title: "SUVs",
    seats: "7 Seats",
    bags: "4 Bags",
    image: "/images/redesign/cat-suv.jpg",
    fallbackFrom: 75,
  },
  {
    type: "LUXURY",
    title: "Luxury Cars",
    seats: "4 Seats",
    bags: "3 Bags",
    image: "/images/redesign/cat-luxury.jpg",
    fallbackFrom: 140,
  },
  {
    type: "VAN",
    title: "Tour Vans",
    seats: "9 Seats",
    bags: "6 Bags",
    image: "/images/redesign/cat-van.jpg",
    fallbackFrom: 70,
  },
  {
    type: "MINI_BUS",
    title: "Mini Buses",
    seats: "22 Seats",
    bags: "12 Bags",
    image: "/images/redesign/cat-minibus.jpg",
    fallbackFrom: 110,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: "1. Search",
    desc: "Choose your city, dates, and rental service.",
    icon: Search,
  },
  {
    num: "2. Book",
    desc: "Compare upfront prices and confirm instantly.",
    icon: CalendarCheck,
  },
  {
    num: "3. Pick Up",
    desc: "Meet your vetted driver or collect the keys.",
    icon: Car,
  },
  {
    num: "4. Drive & Enjoy",
    desc: "Travel across Sri Lanka with peace of mind.",
    icon: KeyRound,
  },
  {
    num: "5. Return",
    desc: "Complete your trip and pay smoothly at pickup.",
    icon: RotateCcw,
  },
];

const TESTIMONIALS = [
  {
    name: "Nimali F.",
    route: "Colombo → Kandy",
    quote:
      "Excellent service and clear upfront rates! Our Toyota Premio arrived spotless and the chauffeur knew every scenic shortcut.",
    avatar:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80",
  },
  {
    name: "John M.",
    route: "Airport Transfer · CMB",
    quote:
      "Smooth airport pickup after a long flight. Fixed distance pricing meant zero bargaining at arrivals. Highly recommended!",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80",
  },
  {
    name: "Kasun R.",
    route: "Self-Drive · Galle",
    quote:
      "Booked a hybrid compact for the weekend in two minutes. Clean car, fair daily cap pricing, and zero hidden charges.",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80",
  },
];

export default async function HomePage() {
  let featured = [] as Awaited<ReturnType<typeof searchVehicles>>["items"];
  let cities: Array<{ id: string; name: string; slug: string }> = [];
  let currency = "USD";
  let cancellationWindowHours = 24;
  const lowestRateByType = new Map<VehicleType, number>();

  try {
    const [catalog, activeCities, settings, globalRates] = await Promise.all([
      searchVehicles(prisma, { sort: "recommended", page: 1, pageSize: 6 }),
      getCachedActiveCities(prisma),
      getSettings(prisma),
      getCachedGlobalPricing(prisma),
    ]);
    featured = catalog.items;
    cities = activeCities;
    currency = settings.currency;
    cancellationWindowHours = settings.cancellationWindowHours;

    for (const r of globalRates) {
      if (r.serviceType !== "WITH_DRIVER" && r.serviceType !== "WITHOUT_DRIVER") {
        continue;
      }
      const val = Number(r.dailyRate);
      const prev = lowestRateByType.get(r.vehicleType);
      if (prev === undefined || val < prev) {
        lowestRateByType.set(r.vehicleType, val);
      }
    }
  } catch {
    // Graceful render even before DB is seeded
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoRental",
    name: "RideFlow",
    url: env.NEXT_PUBLIC_SITE_URL,
    description:
      "Trusted vehicle rentals with professional drivers, self-drive, airport transfers, and wedding hire across Sri Lanka.",
    areaServed: "Sri Lanka",
  };

  return (
    <div className="bg-surface">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* HERO SECTION WITH FULL-BLEED SCENIC ROAD & FLOATING SEARCH BAR */}
      <section className="relative">
        {/* Background Photo Layer */}
        <div className="relative overflow-hidden bg-[#DCE5EF] pb-28 pt-12 sm:pb-32 sm:pt-16 lg:pb-36 lg:pt-20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/redesign/hero-road.jpg"
            alt="Modern executive sedan driving along a scenic coastal highway in Sri Lanka"
            fetchPriority="high"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
          />
          {/* Left-side soft readability veil keeping the car on the right vivid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F4F7FA]/95 via-[#F4F7FA]/75 to-transparent lg:from-[#F4F7FA]/90 lg:via-[#F4F7FA]/50 lg:to-transparent"
          />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl">
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[54px]">
                Drive Your Journey,
                <span className="mt-1 block text-[#E0A100]">Your Way.</span>
              </h1>
              <p className="mt-4 max-w-md text-base leading-relaxed text-ink-secondary sm:text-lg">
                Explore Sri Lanka with comfort and style. Verified vehicles,
                vetted chauffeurs, and transparent upfront rates.
              </p>

              {/* 3 Trust Badges (DriveX style circular amber rings) */}
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-brand bg-white/90 text-primary shadow-xs">
                    <Receipt className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-ink">No Hidden Charges</p>
                    <p className="text-[11px] text-ink-secondary">
                      Transparent Pricing
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-brand bg-white/90 text-primary shadow-xs">
                    <Clock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-ink">Free Cancellation</p>
                    <p className="text-[11px] text-ink-secondary">
                      Up to {cancellationWindowHours} Hours
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-brand bg-white/90 text-primary shadow-xs">
                    <Headphones className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-bold text-ink">24/7 Support</p>
                    <p className="text-[11px] text-ink-secondary">
                      We&apos;re Here to Help
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Overlapping Floating Tabbed Search Widget */}
        <div className="relative z-20 mx-auto -mt-20 max-w-7xl px-4 sm:-mt-24 sm:px-6 lg:px-8">
          <HeroSearchBar cities={cities} />
        </div>
      </section>

      {/* CHOOSE YOUR RIDE — VEHICLE CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold uppercase tracking-tight text-ink sm:text-2xl">
              Choose Your Ride
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Find the perfect vehicle for your next adventure across Sri Lanka
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/vehicles">
              <span>View All Cars</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {RIDE_CATEGORIES.map((cat) => {
            const rate = lowestRateByType.get(cat.type) ?? cat.fallbackFrom;
            return (
              <Link
                key={cat.type}
                href={`/vehicles?vehicleType=${cat.type}`}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-white p-3.5 shadow-[0_2px_10px_rgba(17,24,39,0.04)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_10px_24px_rgba(17,24,39,0.08)]"
              >
                <div>
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.image}
                      alt={cat.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-ink group-hover:text-primary">
                    {cat.title}
                  </h3>
                  <div className="mt-1.5 flex items-center gap-3 text-[11px] text-ink-muted">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      {cat.seats}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      {cat.bags}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-baseline justify-between border-t border-border pt-2.5">
                  <span className="text-[11px] text-ink-muted">From</span>
                  <span className="font-mono text-sm font-bold tabular-nums text-primary">
                    {formatCurrency(rate, currency)}
                    <span className="font-sans text-[10px] font-normal text-ink-muted">
                      {" "}
                      / day
                    </span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* DUAL PROMO BANNERS (DARK LEFT + LIGHT RIGHT) */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Left Dark Banner: Airport Transfers */}
          <div className="relative min-h-[210px] overflow-hidden rounded-2xl bg-charcoal p-6 text-white shadow-sm sm:p-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/redesign/promo-dark.jpg"
              alt="Private airport transfer car at golden twilight"
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/90 to-transparent"
            />
            <div className="relative z-10 flex h-full max-w-xs flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Airport Transfers
                </p>
                <h3 className="mt-1.5 text-2xl font-bold leading-tight sm:text-3xl">
                  Fixed-Route{" "}
                  <span className="text-brand">CMB Pickups</span>
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  Transparent base fee plus per-km road pricing with meet-and-greet
                  service across Sri Lanka.
                </p>
              </div>
              <div className="mt-5">
                <Button asChild variant="cta" size="sm" className="px-5">
                  <Link href="/airport-transfers">Book Now</Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Right Light Banner: Self-Drive & Multi-Day Rentals */}
          <div className="relative min-h-[210px] overflow-hidden rounded-2xl border border-border bg-white p-6 text-ink shadow-sm sm:p-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/redesign/promo-light.jpg"
              alt="Happy traveller enjoying a self-drive rental car in Sri Lanka"
              loading="lazy"
              decoding="async"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/95 to-transparent"
            />
            <div className="relative z-10 flex h-full max-w-xs flex-col justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Self-Drive &amp; Long Term
                </p>
                <h3 className="mt-1.5 text-2xl font-bold leading-tight sm:text-3xl">
                  Drive At{" "}
                  <span className="text-primary">Your Own Pace</span>
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                  Smart daily rate caps on multi-day self-drive rentals — ideal
                  for business trips and coastal getaways.
                </p>
              </div>
              <div className="mt-5">
                <Button asChild variant="primary" size="sm" className="px-5">
                  <Link href="/self-drive">Explore Self-Drive</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED VEHICLES (TOP DEALS STYLE) */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold uppercase tracking-tight text-ink sm:text-2xl">
              Featured Vehicles
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Hand-picked verified vehicles ready for instant booking
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/vehicles">
              <span>View All Vehicles</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </Link>
          </Button>
        </div>

        {featured.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-border bg-white p-8 text-center text-sm text-ink-secondary">
            Vehicles are being prepared. Check back shortly.
          </div>
        )}
      </section>

      {/* HOW IT WORKS (5-STEP HORIZONTAL FLOW) */}
      <section className="border-y border-border bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-xl font-bold uppercase tracking-tight text-ink sm:text-2xl">
              How It Works
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Five simple steps from search to confirmed pickup
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="relative flex items-start gap-3.5 lg:flex-col lg:items-center lg:text-center"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-brand/50 bg-brand-soft text-primary">
                    <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-ink">{step.num}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                      {step.desc}
                    </p>
                  </div>
                  {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                    <ArrowRight
                      className="pointer-events-none absolute -right-4 top-4 hidden h-4 w-4 text-ink-muted/60 lg:block"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS + PARTNER CTA CARD */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Left: What Our Customers Say */}
          <div className="flex flex-col justify-between lg:col-span-8">
            <div className="mb-5">
              <h2 className="text-xl font-bold uppercase tracking-tight text-ink sm:text-2xl">
                What Our Customers Say
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Trusted by local commuters and international travellers across
                Sri Lanka
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <div
                  key={item.name}
                  className="flex flex-col justify-between rounded-2xl border border-border bg-white p-5 shadow-[0_2px_10px_rgba(17,24,39,0.04)]"
                >
                  <div>
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.avatar}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="h-11 w-11 rounded-full object-cover ring-2 ring-brand/40"
                      />
                      <div>
                        <div className="flex items-center gap-0.5 text-brand">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className="h-3.5 w-3.5 fill-brand text-brand"
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <p className="mt-0.5 text-xs font-bold text-ink">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-ink-muted">{item.route}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Dark Driver Partner Card (Matching Reference Right Dark Block) */}
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl bg-charcoal p-6 text-white shadow-md lg:col-span-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-brand/15 px-2.5 py-1 text-[11px] font-semibold text-brand">
                <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                Driver &amp; Fleet Partners
              </span>
              <h3 className="mt-3 text-2xl font-bold leading-tight">
                Earn With Your{" "}
                <span className="text-brand">Vehicle</span>
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                List your car, SUV, or van on RideFlow. Choose which services
                each vehicle offers and request custom rates anytime.
              </p>

              <ul className="mt-4 space-y-2 text-xs text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
                  <span>4 built-in booking services</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
                  <span>Automatic double-booking protection</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
                  <span>Direct payouts at trip pickup</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button asChild variant="cta" className="w-full">
                <Link href="/become-a-driver">Become a Driver</Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Popular Destinations Quick Strip */}
        {cities.length > 0 && (
          <div className="mt-10 rounded-2xl border border-border bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Popular Rental Locations in Sri Lanka
              </p>
              <Link
                href="/vehicles"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Browse all locations →
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {cities.slice(0, 10).map((c) => (
                <Link
                  key={c.id}
                  href={`/rentals/${c.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-brand hover:bg-brand-soft/60"
                >
                  <MapPin className="h-3.5 w-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span>{c.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
