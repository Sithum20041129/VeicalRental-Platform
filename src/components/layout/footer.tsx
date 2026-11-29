import Link from "next/link";
import { Car } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-white pb-20 md:pb-8 no-print">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <Link
              href="/"
              className="flex items-center gap-2 font-heading text-xl font-extrabold text-primary"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                <Car className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>RideFlow</span>
            </Link>
            <p className="mt-3 text-sm text-slate-600">
              Trusted vehicle rentals across Sri Lanka — drive yourself or travel
              with an experienced, vetted chauffeur.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-ink">Rentals</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/vehicles" className="hover:text-primary">
                  Browse all vehicles
                </Link>
              </li>
              <li>
                <Link href="/with-driver" className="hover:text-primary">
                  With a professional driver
                </Link>
              </li>
              <li>
                <Link href="/self-drive" className="hover:text-primary">
                  Self-drive rentals
                </Link>
              </li>
              <li>
                <Link href="/rentals/colombo" className="hover:text-primary">
                  Rentals in Colombo
                </Link>
              </li>
              <li>
                <Link href="/rentals/kandy" className="hover:text-primary">
                  Rentals in Kandy
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-ink">Company</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/how-it-works" className="hover:text-primary">
                  How it works
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-primary">
                  Frequently asked questions
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-primary">
                  About RideFlow
                </Link>
              </li>
              <li>
                <Link href="/become-a-driver" className="hover:text-primary">
                  Become a driver
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-ink">Policies</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/cancellation-policy" className="hover:text-primary">
                  Cancellation policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-primary">
                  Terms of service
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-primary">
                  Privacy policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-border pt-6 text-xs text-slate-500 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} RideFlow Sri Lanka. All rights reserved.</p>
          <p>Prices shown in LKR · All times in Colombo time (Asia/Colombo)</p>
        </div>
      </div>
    </footer>
  );
}
