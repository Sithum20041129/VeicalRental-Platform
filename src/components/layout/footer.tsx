import Link from "next/link";
import { Car } from "lucide-react";

export function Footer() {
  return (
    <footer className="relative z-10 mt-auto w-full border-t border-border bg-card pt-10 pb-20 md:pb-8 no-print">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="flex flex-col justify-between gap-4">
            <div>
              <Link
                href="/"
                className="flex items-center gap-2.5 text-lg font-medium tracking-tight text-ink"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Car className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span>RideFlow</span>
              </Link>
              <p className="mt-3 text-sm text-ink-secondary">
                Vehicle rentals across Sri Lanka — drive yourself or travel with a
                vetted chauffeur.
              </p>
            </div>

            <p className="text-xs text-ink-muted">
              © {new Date().getFullYear()} RideFlow Sri Lanka. All rights reserved.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-medium text-ink">Rentals</h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link
                  href="/vehicles"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Browse all vehicles
                </Link>
              </li>
              <li>
                <Link
                  href="/with-driver"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  With a professional driver
                </Link>
              </li>
              <li>
                <Link
                  href="/self-drive"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Self-drive rentals
                </Link>
              </li>
              <li>
                <Link
                  href="/rentals/colombo"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Rentals in Colombo
                </Link>
              </li>
              <li>
                <Link
                  href="/rentals/kandy"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Rentals in Kandy
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:justify-self-center md:text-center">
            <h4 className="text-sm font-medium text-ink">Company</h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link
                  href="/how-it-works"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  How it works
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Frequently asked questions
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  About RideFlow
                </Link>
              </li>
              <li>
                <Link
                  href="/become-a-driver"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Become a driver
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:justify-self-end md:text-right">
            <h4 className="text-sm font-medium text-ink">Policies</h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-secondary">
              <li>
                <Link
                  href="/cancellation-policy"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Cancellation policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Terms of service
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Privacy policy
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
