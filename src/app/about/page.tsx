import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About RideFlow",
  description: "Learn about RideFlow, Sri Lanka's transparent vehicle rental and driver trip platform.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-4">
      <h1 className="font-heading text-3xl font-extrabold text-ink">
        About RideFlow
      </h1>
      <p className="text-slate-600">
        RideFlow connects travellers across Sri Lanka with verified vehicles and
        professional chauffeurs. Every driver is vetted by our operations team,
        prices are shown upfront in LKR, and bookings are protected against double
        reservations at the database level.
      </p>
    </div>
  );
}
