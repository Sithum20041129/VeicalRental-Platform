import Link from "next/link";
import { requirePageRole } from "@/server/auth/requireRole";
import { prisma } from "@/lib/prisma";
import { DriverDashboardSubnav } from "@/components/driver/driver-subnav";

export const dynamic = "force-dynamic";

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
    <div className="w-full px-4 py-6 sm:px-6 lg:px-8">
      <DriverDashboardSubnav />
      {profile && !profile.isProfileComplete && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-border bg-warning-bg p-4">
          <p className="text-sm font-medium text-ink">
            Your driver profile isn&apos;t live yet — complete all 4 onboarding steps
            to start receiving bookings.
          </p>
          <Link
            href={`/driver/onboarding/${profile.onboardingStep}`}
            className="rounded-lg bg-warning px-4 py-2 text-xs font-medium text-white transition-colors duration-150 ease-smooth hover:bg-amber-800"
          >
            Resume Step {profile.onboardingStep} of 4
          </Link>
        </div>
      )}

      {children}
    </div>
  );
}
