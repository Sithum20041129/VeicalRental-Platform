import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Become a RideFlow Driver",
  description:
    "Partner with RideFlow to list your vehicle and receive confirmed bookings across Sri Lanka.",
};

export default function BecomeDriverPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-heading text-3xl font-extrabold text-ink">
        Become a RideFlow driver &amp; vehicle owner
      </h1>
      <p className="text-slate-600">
        RideFlow curates trusted drivers and vehicle owners across Sri Lanka. All
        driver accounts are reviewed and activated by our administration team.
      </p>

      <div className="rounded-2xl border border-border bg-white p-6 space-y-4">
        <h2 className="font-heading text-xl font-bold text-ink">
          How to join in 3 steps
        </h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700">
          <li>
            <strong>Create a RideFlow account</strong> using your email address and
            phone number.
          </li>
          <li>
            <strong>Contact our team</strong> with your registered email and vehicle
            details so an administrator can upgrade your account to Driver status.
          </li>
          <li>
            <strong>Complete the 4-step Driver Onboarding Wizard</strong> (profile,
            operating cities, vehicle photos, and pricing) to go live immediately.
          </li>
        </ol>
        <div className="pt-2 flex flex-wrap gap-3">
          <Button asChild variant="cta">
            <Link href="/register">Create an account</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/login">Already upgraded? Log in</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
