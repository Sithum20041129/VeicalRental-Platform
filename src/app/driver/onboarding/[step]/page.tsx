import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { OnboardingWizard } from "@/components/driver/onboarding-wizard";

export const dynamic = "force-dynamic";

export default async function DriverOnboardingStepPage({
  params,
}: {
  params: Promise<{ step: string }>;
}) {
  const user = await requirePageRole(["DRIVER", "ADMIN"]);
  const { step: stepParam } = await params;
  const stepNum = Math.min(4, Math.max(1, Number(stepParam) || 1));

  if (Number(stepParam) !== stepNum) {
    redirect(`/driver/onboarding/${stepNum}`);
  }

  const [profile, cities, globalPricing, settings] = await Promise.all([
    prisma.driverProfile.findUnique({
      where: { userId: user.id },
      include: {
        serviceCities: true,
        vehicles: true,
      },
    }),
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, region: true },
    }),
    prisma.globalPricing.findMany(),
    getSettings(prisma),
  ]);

  const v = profile?.vehicles[0] ?? null;

  return (
    <OnboardingWizard
      step={stepNum}
      cities={cities}
      currency={settings.currency}
      globalRates={globalPricing.map((g) => ({
        vehicleType: g.vehicleType,
        serviceType: g.serviceType,
        hourlyRate: Number(g.hourlyRate.toString()),
        dailyRate: Number(g.dailyRate.toString()),
      }))}
      initial={{
        displayName: profile?.displayName ?? user.name,
        age: profile?.age ?? "",
        yearsExperience: profile?.yearsExperience ?? "",
        bio: profile?.bio ?? "",
        photoUrl: profile?.photoUrl ?? "",
        homeCityId: profile?.homeCityId ?? "",
        serviceCityIds:
          profile?.serviceCities.map((sc) => sc.cityId) ?? [],
        offeredService: v?.offeredService ?? "WITH_DRIVER",
        vehicle: v
          ? {
              make: v.make,
              model: v.model,
              year: v.year,
              vehicleType: v.vehicleType,
              licensePlate: v.licensePlate,
              seats: v.seats,
              transmission: v.transmission === "Manual" ? "Manual" : "Automatic",
              hasAC: v.hasAC,
              kmPerLiter: v.kmPerLiter,
              description: v.description,
              conditions: v.conditions,
              photos: v.photos,
            }
          : null,
      }}
    />
  );
}
