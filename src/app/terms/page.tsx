import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-4">
      <h1 className="font-heading text-3xl font-extrabold text-ink">
        Terms of Service
      </h1>
      <p className="text-sm text-slate-600">
        By confirming a booking on RideFlow, you agree to provide accurate contact
        and (for self-drive rentals) valid driving licence information, follow the
        vehicle&apos;s stated rental conditions, and settle payment at pickup.
      </p>
    </div>
  );
}
