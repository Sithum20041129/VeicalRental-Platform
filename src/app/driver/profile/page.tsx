import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { EditDriverProfileForm } from "@/components/driver/edit-profile-form";

export const dynamic = "force-dynamic";

export default async function DriverProfilePage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/profile");
  const [profile, cities] = await Promise.all([
    prisma.driverProfile.findUnique({
      where: { userId: user.id },
      include: { serviceCities: true, vehicles: true },
    }),
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, region: true },
    }),
  ]);

  if (!profile || !profile.homeCityId) redirect("/driver/onboarding/1");

  return (
    <div className="max-w-4xl">
      <EditDriverProfileForm
        cities={cities}
        initial={{
          displayName: profile.displayName ?? user.name,
          age: profile.age ?? 35,
          yearsExperience: profile.yearsExperience ?? 5,
          bio: profile.bio ?? "",
          photoUrl: profile.photoUrl ?? "/images/drivers/driver-1.svg",
          homeCityId: profile.homeCityId,
          serviceCityIds: profile.serviceCities.map((sc) => sc.cityId),
          offeredService: profile.vehicles[0]?.offeredService ?? "WITH_DRIVER",
        }}
      />
    </div>
  );
}
