import type { Metadata } from "next";

export const metadata: Metadata = { title: "Cancellation Policy" };

export default function CancellationPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-4">
      <h1 className="font-heading text-3xl font-extrabold text-ink">
        Cancellation Policy
      </h1>
      <p className="text-sm text-slate-600">
        Customers may cancel confirmed bookings free of charge up to 24 hours
        before the scheduled pickup time (Asia/Colombo). Drivers cannot cancel or
        reject confirmed bookings. For urgent changes inside the 24-hour window,
        an administrator can review and process a cancellation.
      </p>
    </div>
  );
}
