import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Reach the RideFlow support team in Colombo for booking assistance, driver onboarding, or trip changes.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-medium tracking-[-0.015em] text-ink sm:text-4xl">
          Contact us
        </h1>
        <p className="mt-3 text-base text-ink-secondary">
          Questions about a booking, route coverage, or listing your vehicle? Reach
          our Colombo operations team directly.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
            <Mail className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            <span>Email support</span>
          </div>
          <p className="mt-2 font-mono text-sm text-primary">
            support@rideflow.lk
          </p>
          <p className="mt-2 text-sm text-ink-secondary">
            For booking changes, receipts, and driver verification inquiries.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
            <Phone className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            <span>Phone desk</span>
          </div>
          <p className="mt-2 font-mono text-sm text-ink">+94 11 234 5678</p>
          <p className="mt-2 text-sm text-ink-secondary">
            Direct assistance for active pickups and urgent route updates.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
            <Clock className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            <span>Operating hours</span>
          </div>
          <p className="mt-2 font-mono text-sm text-ink">
            07:00 – 22:00 (Asia/Colombo)
          </p>
          <p className="mt-2 text-sm text-ink-secondary">
            Daily support including weekends and public holidays.
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-ink">
            <MapPin className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            <span>Office</span>
          </div>
          <p className="mt-2 text-sm font-medium text-ink">Colombo 03, Sri Lanka</p>
          <p className="mt-2 text-sm text-ink-secondary">
            Vehicle inspections and driver onboarding by appointment.
          </p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-6">
        <div className="flex-1 min-w-[220px]">
          <h2 className="text-base font-medium text-ink">
            Looking for quick answers?
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Check our frequently asked questions or browse available vehicles.
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild variant="outline">
            <Link href="/faq">View FAQ</Link>
          </Button>
          <Button asChild variant="cta">
            <Link href="/vehicles">Browse vehicles</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
