import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import type { VehicleType } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AdminDriversPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    vehicleType?: string;
    cityId?: string;
    status?: string;
  }>;
}) {
  await requirePageRole(["ADMIN"], "/admin/drivers");
  const sp = await searchParams;
  const q = sp.q?.trim().toLowerCase() ?? "";

  const [drivers, cities] = await Promise.all([
    prisma.driverProfile.findMany({
      include: {
        user: { select: { name: true, email: true, phone: true } },
        homeCity: true,
        vehicles: true,
        bookings: {
          select: { id: true, status: true, startTime: true, endTime: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.city.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  const now = new Date();
  const enriched = drivers
    .map((d) => {
      const v = d.vehicles[0];
      const onTripNow = d.bookings.some(
        (b) =>
          b.status === "IN_PROGRESS" ||
          (b.status === "CONFIRMED" && b.startTime <= now && b.endTime >= now)
      );
      const statusLabel = d.isRemoved
        ? "Removed"
        : !d.isProfileComplete
        ? "Setup incomplete"
        : !v?.isListed
        ? "Hidden"
        : onTripNow
        ? "On trip"
        : "Available now";
      const completedTrips = d.bookings.filter(
        (b) => b.status === "COMPLETED"
      ).length;
      return { driver: d, vehicle: v, statusLabel, completedTrips };
    })
    .filter(({ driver, vehicle, statusLabel }) => {
      if (q) {
        const hay = `${driver.displayName ?? ""} ${driver.user.name} ${
          driver.user.email
        } ${vehicle?.licensePlate ?? ""} ${vehicle?.make ?? ""} ${
          vehicle?.model ?? ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (sp.vehicleType && vehicle?.vehicleType !== sp.vehicleType) {
        return false;
      }
      if (sp.cityId && driver.homeCityId !== sp.cityId) {
        return false;
      }
      if (sp.status && statusLabel !== sp.status) {
        return false;
      }
      return true;
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          Driver Directory
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {enriched.length} driver(s) shown
        </p>
      </div>

      <form className="grid grid-cols-1 gap-3 rounded-2xl border border-border bg-white p-4 sm:grid-cols-5">
        <Input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Name, email, or plate..."
        />
        <Select name="vehicleType" defaultValue={sp.vehicleType ?? ""}>
          <option value="">All vehicle types</option>
          {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map((vt) => (
            <option key={vt} value={vt}>
              {VEHICLE_TYPE_LABELS[vt]}
            </option>
          ))}
        </Select>
        <Select name="cityId" defaultValue={sp.cityId ?? ""}>
          <option value="">All home cities</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={sp.status ?? ""}>
          <option value="">All statuses</option>
          <option value="Available now">Available now</option>
          <option value="On trip">On trip</option>
          <option value="Hidden">Hidden</option>
          <option value="Setup incomplete">Setup incomplete</option>
          <option value="Removed">Removed</option>
        </Select>
        <Button type="submit" variant="primary">
          Apply filters
        </Button>
      </form>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {enriched.map(({ driver, vehicle, statusLabel, completedTrips }) => (
          <Link
            key={driver.id}
            href={`/admin/drivers/${driver.id}`}
            className="flex items-start gap-4 rounded-2xl border border-border bg-white p-4 shadow-xs hover:border-primary"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={driver.photoUrl ?? "/images/drivers/driver-1.svg"}
              alt={driver.displayName ?? driver.user.name}
              className="h-14 w-14 rounded-full object-cover border border-border"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-base font-bold text-ink truncate">
                  {driver.displayName ?? driver.user.name}
                </h2>
                <Badge
                  tone={
                    statusLabel === "Available now"
                      ? "green"
                      : statusLabel === "Removed"
                      ? "red"
                      : statusLabel === "On trip"
                      ? "blue"
                      : "amber"
                  }
                >
                  {statusLabel}
                </Badge>
              </div>
              <p className="mt-0.5 text-sm text-slate-600">
                {vehicle
                  ? `${vehicle.year} ${vehicle.make} ${vehicle.model} (${VEHICLE_TYPE_LABELS[vehicle.vehicleType]})`
                  : "No vehicle added yet"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {driver.homeCity?.name ?? "No city"} · {completedTrips} completed
                trip(s)
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
