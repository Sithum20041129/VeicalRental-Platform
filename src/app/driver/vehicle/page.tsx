import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { EditVehicleForm } from "@/components/driver/edit-vehicle-form";

export const dynamic = "force-dynamic";

export default async function DriverVehiclePage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/vehicle");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
    include: { vehicles: true },
  });
  const vehicle = profile?.vehicles[0];
  if (!vehicle) redirect("/driver/onboarding/3");

  return (
    <div className="max-w-4xl">
      <EditVehicleForm
        vehicle={{
          id: vehicle.id,
          make: vehicle.make,
          model: vehicle.model,
          year: vehicle.year,
          vehicleType: vehicle.vehicleType,
          licensePlate: vehicle.licensePlate,
          seats: vehicle.seats,
          transmission: vehicle.transmission,
          hasAC: vehicle.hasAC,
          kmPerLiter: vehicle.kmPerLiter,
          description: vehicle.description,
          conditions: vehicle.conditions,
          photos: vehicle.photos,
        }}
      />
    </div>
  );
}
