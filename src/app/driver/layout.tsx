import Link from "next/link";
import { requirePageRole } from "@/server/auth/requireRole";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const DRIVER_NAV = [
  { href: "/driver", label: "Dashboard" },
  { href: "/driver/trips", label: "My Trips" },
  { href: "/driver/vehicle", label: "Vehicle" },
  { href: "/driver/profile", label: "Profile & Cities" },
  { href: "/driver/pricing", label: "Pricing" },
  { href: "/driver/availability", label: "Block-outs" },
];

export default async function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
    select: { isProfileComplete: true, onboardingStep: true },
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-cta">
            Driver Portal
          </p>
          <h2 className="font-heading text-xl font-bold text-ink">
            Welcome, {user.name}
          </h2>
        </div>

        <nav
          aria-label="Driver portal navigation"
          className="flex flex-wrap gap-2"
        >
          {DRIVER_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-ink hover:border-primary hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      {profile && !profile.isProfileComplete && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-warning-bg p-4">
          <p className="text-sm font-semibold text-amber-950">
            Your driver profile isn&apos;t live yet — complete all 4 onboarding steps
            to start receiving bookings.
          </p>
          <Link
            href={`/driver/onboarding/${profile.onboardingStep}`}
            className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700"
          >
            Resume Step {profile.onboardingStep} of 4
          </Link>
        </div>
      )}

      {children}
    </div>
  );
}
