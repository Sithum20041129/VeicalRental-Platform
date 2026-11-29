import { redirect } from "next/navigation";
import type { ServiceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { resolveEffectivePrice } from "@/server/services/pricing";
import { DriverPricingClient } from "@/components/driver/driver-pricing-client";

export const dynamic = "force-dynamic";

export default async function DriverPricingPage() {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/pricing");
  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
    include: { vehicles: true },
  });
  const vehicle = profile?.vehicles[0];
  if (!vehicle) redirect("/driver/onboarding/3");

  const offeredServices: ServiceType[] =
    vehicle.offeredService === "BOTH"
      ? ["WITH_DRIVER", "WITHOUT_DRIVER"]
      : [vehicle.offeredService];

  const [settings, requests, ...resolved] = await Promise.all([
    getSettings(prisma),
    prisma.pricingRequest.findMany({
      where: { vehicleId: vehicle.id },
      orderBy: { requestedAt: "desc" },
    }),
    ...offeredServices.map((st) =>
      resolveEffectivePrice(prisma, vehicle.id, vehicle.vehicleType, st)
    ),
  ]);

  const effectiveRates = offeredServices.map((st, idx) => {
    const r = resolved[idx];
    return {
      serviceType: st,
      hourlyRate: r ? Number(r.hourlyRate.toFixed(2)) : 0,
      dailyRate: r ? Number(r.dailyRate.toFixed(2)) : 0,
      source: r ? r.rateSource : ("NONE" as const),
    };
  });

  return (
    <DriverPricingClient
      vehicleId={vehicle.id}
      offeredServices={offeredServices}
      effectiveRates={effectiveRates}
      currency={settings.currency}
      requests={requests.map((r) => ({
        id: r.id,
        serviceType: r.serviceType,
        hourlyRate: Number(r.hourlyRate.toString()),
        dailyRate: Number(r.dailyRate.toString()),
        status: r.status,
        adminNote: r.adminNote,
        requestedAt: r.requestedAt.toISOString(),
      }))}
    />
  );
}
