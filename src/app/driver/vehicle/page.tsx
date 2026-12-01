import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getServiceVehiclePolicy } from "@/server/services/site-services";
import { DriverVehiclesClient } from "@/components/driver/driver-vehicles-client";

export const dynamic = "force-dynamic";

export default async function DriverVehiclePage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/vehicle");
  const [profile, policy] = await Promise.all([
    prisma.driverProfile.findUnique({
      where: { userId: user.id },
      include: { vehicles: { orderBy: { createdAt: "asc" } } },
    }),
    getServiceVehiclePolicy(prisma),
  ]);

  if (!profile || profile.vehicles.length === 0) {
    redirect("/driver/onboarding/3");
  }

  return (
    <DriverVehiclesClient
      policy={policy}
      vehicles={profile.vehicles.map((v) => ({
        id: v.id,
        make: v.make,
        model: v.model,
        year: v.year,
        vehicleType: v.vehicleType,
        licensePlate: v.licensePlate,
        seats: v.seats,
        transmission: v.transmission,
        hasAC: v.hasAC,
        kmPerLiter: v.kmPerLiter,
        description: v.description,
        conditions: v.conditions,
        photos: v.photos,
        offeredService: v.offeredService,
        serviceTypes: v.serviceTypes,
        isListed: v.isListed,
      }))}
    />
  );
}
