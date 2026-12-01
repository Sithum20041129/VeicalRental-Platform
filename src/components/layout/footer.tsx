import Link from "next/link";
import { Car, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

export function Footer({
  contactEmail = "support@rideflow.lk",
  contactPhone = "+94 77 123 4567",
}: {
  contactEmail?: string;
  contactPhone?: string;
}) {
  return (
    <footer className="relative z-10 mt-auto w-full border-t border-white/10 bg-charcoal-deep text-slate-300 pt-14 pb-20 md:pb-8 no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand/40 bg-brand/10 text-brand">
                <Car className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <span className="text-lg font-bold leading-none tracking-tight text-white">
                  Ride<span className="text-brand">Flow</span>
                </span>
                <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.22em] text-slate-400">
                  Vehicle Rental
                </span>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-slate-400">
              Your trusted partner for vehicle rentals across Sri Lanka. Vetted
              drivers, transparent pricing, and instant booking confirmation.
            </p>
            <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200">
              <ShieldCheck className="h-4 w-4 text-brand" strokeWidth={1.75} aria-hidden="true" />
              <span>Pay at pickup · No hidden fees</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Quick Links
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
              <li>
                <Link href="/" className="transition-colors hover:text-brand">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/vehicles" className="transition-colors hover:text-brand">
                  Browse Vehicles
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="transition-colors hover:text-brand">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-brand">
                  About RideFlow
                </Link>
              </li>
              <li>
                <Link href="/faq" className="transition-colors hover:text-brand">
                  FAQs
                </Link>
              </li>
              <li>
                <Link href="/become-a-driver" className="transition-colors hover:text-brand">
                  Become a Driver
                </Link>
              </li>
            </ul>
          </div>

          {/* Our Services */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Our Services
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
              <li>
                <Link href="/with-driver" className="transition-colors hover:text-brand">
                  With Professional Driver
                </Link>
              </li>
              <li>
                <Link href="/self-drive" className="transition-colors hover:text-brand">
                  Self-Drive Rentals
                </Link>
              </li>
              <li>
                <Link href="/airport-transfers" className="transition-colors hover:text-brand">
                  Airport Transfers
                </Link>
              </li>
              <li>
                <Link href="/wedding-events" className="transition-colors hover:text-brand">
                  Wedding &amp; Event Hire
                </Link>
              </li>
            </ul>
          </div>

          {/* Top Locations */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Top Locations
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-400">
              <li>
                <Link href="/rentals/colombo" className="transition-colors hover:text-brand">
                  Colombo
                </Link>
              </li>
              <li>
                <Link href="/rentals/kandy" className="transition-colors hover:text-brand">
                  Kandy
                </Link>
              </li>
              <li>
                <Link href="/rentals/galle" className="transition-colors hover:text-brand">
                  Galle
                </Link>
              </li>
              <li>
                <Link href="/rentals/negombo" className="transition-colors hover:text-brand">
                  Negombo
                </Link>
              </li>
              <li>
                <Link href="/rentals/ella" className="transition-colors hover:text-brand">
                  Ella
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Us */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Contact Us
            </h4>
            <ul className="mt-4 space-y-3 text-xs text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
                <span>Colombo, Western Province, Sri Lanka</span>
              </li>
              <li>
                <a
                  href={`tel:${contactPhone}`}
                  className="flex items-center gap-2.5 transition-colors hover:text-brand"
                >
                  <Phone className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
                  <span>{contactPhone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${contactEmail}`}
                  className="flex items-center gap-2.5 transition-colors hover:text-brand"
                >
                  <Mail className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden="true" />
                  <span>{contactEmail}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} RideFlow Vehicle Rentals. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/cancellation-policy" className="transition-colors hover:text-white">
              Cancellation Policy
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
