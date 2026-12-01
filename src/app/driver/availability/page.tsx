import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { formatBusinessDateTime } from "@/lib/time";
import { AvailabilityBlocksClient } from "@/components/driver/availability-blocks-client";

export const dynamic = "force-dynamic";

export default async function DriverAvailabilityPage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/availability");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
    include: { vehicles: { orderBy: { createdAt: "asc" } } },
  });
  if (!profile || profile.vehicles.length === 0) {
    redirect("/driver/onboarding/3");
  }

  const vehicleIds = profile.vehicles.map((v) => v.id);
  const [blocks, settings] = await Promise.all([
    prisma.vehicleBlock.findMany({
      where: { vehicleId: { in: vehicleIds } },
      include: {
        vehicle: {
          select: { year: true, make: true, model: true, licensePlate: true },
        },
      },
      orderBy: { startTime: "asc" },
    }),
    getSettings(prisma),
  ]);

  return (
    <AvailabilityBlocksClient
      vehicles={profile.vehicles.map((v) => ({
        id: v.id,
        label: `${v.year} ${v.make} ${v.model} · ${v.licensePlate}`,
      }))}
      blocks={blocks.map((b) => ({
        id: b.id,
        vehicleLabel: `${b.vehicle.year} ${b.vehicle.make} ${b.vehicle.model} · ${b.vehicle.licensePlate}`,
        startFormatted: formatBusinessDateTime(b.startTime, settings.timezone),
        endFormatted: formatBusinessDateTime(b.endTime, settings.timezone),
        reason: b.reason,
      }))}
    />
  );
}
