import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 space-y-4">
      <h1 className="font-heading text-3xl font-extrabold text-ink">
        Privacy Policy
      </h1>
      <p className="text-sm text-slate-600">
        RideFlow protects your personal information. Phone numbers and email
        addresses are shared with your assigned driver only after a booking is
        confirmed. Driving licence images are stored privately and accessible only
        to you and authorized administrators.
      </p>
    </div>
  );
}
