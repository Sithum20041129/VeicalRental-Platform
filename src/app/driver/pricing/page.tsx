import Link from "next/link";
import { redirect } from "next/navigation";
import type { ServiceType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { resolveEffectivePrice } from "@/server/services/pricing";
import { DriverPricingClient } from "@/components/driver/driver-pricing-client";

export const dynamic = "force-dynamic";

export default async function DriverPricingPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicleId?: string }>;
}) {
  const user = await requirePageRole(["DRIVER", "ADMIN"], "/driver/pricing");
  const sp = await searchParams;

  const profile = await prisma.driverProfile.findUnique({
    where: { userId: user.id },
    include: { vehicles: { orderBy: { createdAt: "asc" } } },
  });
  if (!profile || profile.vehicles.length === 0) {
    redirect("/driver/onboarding/3");
  }

  const vehicle =
    profile.vehicles.find((v) => v.id === sp.vehicleId) ?? profile.vehicles[0];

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
    <div className="mx-auto max-w-4xl space-y-6">
      {profile.vehicles.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {profile.vehicles.map((v) => {
            const active = v.id === vehicle.id;
            return (
              <Link
                key={v.id}
                href={`/driver/pricing?vehicleId=${v.id}`}
                className={`rounded-xl border px-3.5 py-2 text-sm transition-colors duration-150 ease-smooth ${
                  active
                    ? "border-primary bg-card font-medium text-ink shadow-[0_1px_2px_rgba(31,27,22,0.05)]"
                    : "border-border bg-surface text-ink-secondary hover:bg-raised hover:text-ink"
                }`}
              >
                {v.year} {v.make} {v.model} ({v.licensePlate})
              </Link>
            );
          })}
        </div>
      )}

      <DriverPricingClient
        key={vehicle.id}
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
    </div>
  );
}
