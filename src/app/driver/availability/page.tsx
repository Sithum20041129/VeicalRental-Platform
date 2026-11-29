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
    include: { vehicles: true },
  });
  const vehicle = profile?.vehicles[0];
  if (!vehicle) redirect("/driver/onboarding/3");

  const [blocks, settings] = await Promise.all([
    prisma.vehicleBlock.findMany({
      where: { vehicleId: vehicle.id },
      orderBy: { startTime: "asc" },
    }),
    getSettings(prisma),
  ]);

  return (
    <AvailabilityBlocksClient
      vehicleId={vehicle.id}
      blocks={blocks.map((b) => ({
        id: b.id,
        startFormatted: formatBusinessDateTime(b.startTime, settings.timezone),
        endFormatted: formatBusinessDateTime(b.endTime, settings.timezone),
        reason: b.reason,
      }))}
    />
  );
}
