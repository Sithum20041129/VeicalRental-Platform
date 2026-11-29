import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "How RideFlow Works",
  description:
    "Learn how to browse vehicles, verify trip availability, and book with instant confirmation in Sri Lanka.",
};

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-ink sm:text-4xl">
          How RideFlow works
        </h1>
        <p className="mt-3 text-lg text-slate-600">
          Booking a vehicle in Sri Lanka shouldn&apos;t require endless phone calls or
          guessing prices.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-white p-6">
          <p className="text-sm font-bold text-primary">Step 1</p>
          <h2 className="mt-1 font-heading text-xl font-bold text-ink">
            Browse freely
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Filter vehicles by type, city, passenger seats, and whether you want a
            professional driver or self-drive.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-6">
          <p className="text-sm font-bold text-primary">Step 2</p>
          <h2 className="mt-1 font-heading text-xl font-bold text-ink">
            Check your trip
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Select your pickup city, drop-off city, and dates. We validate
            operating cities, calendar availability, and calculate the exact LKR
            total upfront.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-6">
          <p className="text-sm font-bold text-cta">Step 3</p>
          <h2 className="mt-1 font-heading text-xl font-bold text-ink">
            Instant confirmation
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Confirm in one click. Pay at pickup, and receive your booking number
            and driver details immediately.
          </p>
        </div>
      </div>

      <Button asChild variant="cta" size="lg">
        <Link href="/vehicles">Browse available vehicles</Link>
      </Button>
    </div>
  );
}
