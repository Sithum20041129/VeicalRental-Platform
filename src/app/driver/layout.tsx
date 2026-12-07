import Link from "next/link";
import { requirePageRole } from "@/server/auth/requireRole";
import { prisma } from "@/lib/prisma";
import { DriverShellNav } from "@/components/driver/driver-shell-nav";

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
      id: true,
      displayName: true,
      photoUrl: true,
      isProfileComplete: true,
      onboardingStep: true,
      _count: { select: { vehicles: true } },
    },
  });

  const [activeTripsCount, pendingPricingCount] = profile
    ? await Promise.all([
        prisma.booking.count({
          where: {
            driverProfileId: profile.id,
            status: { in: ["CONFIRMED", "IN_PROGRESS"] },
          },
        }),
        prisma.pricingRequest.count({
          where: {
            vehicle: { driverProfileId: profile.id },
            status: "PENDING",
          },
        }),
      ])
    : [0, 0];

  const displayName = profile?.displayName ?? user.name;
  const photoUrl = profile?.photoUrl ?? user.photoUrl ?? null;
  const vehicleCount = profile?._count.vehicles ?? 0;

  return (
    <div className="min-h-[calc(100vh-72px)] bg-surface">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-6">
          <DriverShellNav
            displayName={displayName}
            photoUrl={photoUrl}
            isProfileComplete={profile?.isProfileComplete ?? false}
            onboardingStep={profile?.onboardingStep ?? 1}
            vehicleCount={vehicleCount}
            activeTripsCount={activeTripsCount}
            pendingPricingCount={pendingPricingCount}
          />

          <div className="min-w-0">
            {profile && !profile.isProfileComplete && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-border bg-warning-bg p-4">
                <p className="text-sm font-medium text-ink">
                  Your driver profile isn&apos;t live yet — complete all 4
                  onboarding steps to start receiving bookings.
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
      </div>
    </div>
  );
}
