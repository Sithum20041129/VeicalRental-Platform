import Link from "next/link";
import { Car, CheckCircle2, Clock } from "lucide-react";
import { requirePageRole } from "@/server/auth/requireRole";
import { prisma } from "@/lib/prisma";
import { DriverDashboardSubnav } from "@/components/driver/driver-subnav";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
    select: {
      displayName: true,
      isProfileComplete: true,
      onboardingStep: true,
      _count: { select: { vehicles: true } },
    },
  });

  const displayName = profile?.displayName ?? user.name;
  const vehicleCount = profile?._count.vehicles ?? 0;

  return (
    <div className="bg-surface">
      <section className="border-b border-white/10 bg-charcoal text-white no-print">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                  Driver Portal
                </p>
                {profile && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      profile.isProfileComplete
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-brand/20 text-brand"
                    }`}
                  >
                    {profile.isProfileComplete ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>Live</span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        <span>Step {profile.onboardingStep}/4</span>
                      </>
                    )}
                  </span>
                )}
              </div>
              <h1 className="mt-1 truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {displayName}
              </h1>
              <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                <span className="font-mono font-semibold text-brand">
                  {vehicleCount}
                </span>{" "}
                vehicle{vehicleCount === 1 ? "" : "s"} registered · Manage trips,
                fleet, and custom rates
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="cta" size="sm">
                <Link href="/driver/vehicle">
                  <Car className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>My Vehicles</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="border-white/20 bg-white/5 text-white hover:bg-white/15 hover:text-white"
              >
                <Link href="/driver/trips">View All Trips</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <DriverDashboardSubnav />
        {profile && !profile.isProfileComplete && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-border bg-warning-bg p-4">
            <p className="text-sm font-medium text-ink">
              Your driver profile isn&apos;t live yet — complete all 4 onboarding
              steps to start receiving bookings.
            </p>
            <Link
              href={`/driver/onboarding/${profile.onboardingStep}`}
              className="rounded-lg bg-charcoal px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-charcoal-muted"
            >
              Resume Step {profile.onboardingStep} of 4
            </Link>
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
