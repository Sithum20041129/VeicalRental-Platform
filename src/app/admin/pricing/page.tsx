import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { resolveEffectivePrice } from "@/server/services/pricing";
import { AdminPricingClient } from "@/components/admin/admin-pricing-client";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requirePageRole(["ADMIN"], "/admin/pricing");
  const { tab } = await searchParams;
  const initialTab =
    tab === "overrides" || tab === "requests" ? tab : "global";

  const [settings, globalRates, overrides, requests, vehicles] =
    await Promise.all([
      getSettings(prisma),
      prisma.globalPricing.findMany(),
      prisma.driverPricing.findMany({
        include: {
          vehicle: {
            include: { driverProfile: true },
          },
        },
      }),
      prisma.pricingRequest.findMany({
        where: { status: "PENDING" },
        include: {
          vehicle: { include: { driverProfile: true } },
        },
        orderBy: { requestedAt: "asc" },
      }),
      prisma.vehicle.findMany({
        include: { driverProfile: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

  const enrichedRequests = await Promise.all(
    requests.map(async (req) => {
      const current = await resolveEffectivePrice(
        prisma,
        req.vehicleId,
        req.vehicle.vehicleType,
        req.serviceType
      );
      return {
        id: req.id,
        vehicleId: req.vehicleId,
        vehicleName: `${req.vehicle.year} ${req.vehicle.make} ${req.vehicle.model}`,
        vehicleType: req.vehicle.vehicleType,
        driverName: req.vehicle.driverProfile.displayName ?? "Driver",
        serviceType: req.serviceType,
        requestedHourly: Number(req.hourlyRate.toString()),
        requestedDaily: Number(req.dailyRate.toString()),
        currentHourly: current ? Number(current.hourlyRate.toFixed(2)) : 0,
        currentDaily: current ? Number(current.dailyRate.toFixed(2)) : 0,
        requestedAt: req.requestedAt.toISOString(),
      };
    })
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          Pricing Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage standard company rates, driver-specific overrides, and pricing
          requests.
        </p>
      </div>

      <AdminPricingClient
        initialTab={initialTab}
        currency={settings.currency}
        guardrailPercent={settings.guardrailPercent}
        matrix={globalRates.map((g) => ({
          vehicleType: g.vehicleType,
          serviceType: g.serviceType,
          hourlyRate: Number(g.hourlyRate.toString()),
          dailyRate: Number(g.dailyRate.toString()),
        }))}
        overrides={overrides.map((o) => ({
          id: o.id,
          vehicleId: o.vehicleId,
          vehicleName: `${o.vehicle.year} ${o.vehicle.make} ${o.vehicle.model}`,
          driverName: o.vehicle.driverProfile.displayName ?? "Driver",
          serviceType: o.serviceType,
          hourlyRate: Number(o.hourlyRate.toString()),
          dailyRate: Number(o.dailyRate.toString()),
          setBy: o.setBy,
        }))}
        requests={enrichedRequests}
        vehicles={vehicles.map((v) => ({
          id: v.id,
          label: `${v.year} ${v.make} ${v.model} (${v.driverProfile.displayName ?? v.licensePlate})`,
        }))}
      />
    </div>
  );
}
