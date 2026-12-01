import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Car, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { catalogFilterSchema } from "@/validation/trip";
import { searchVehicles } from "@/server/services/catalog";
import { getSettings } from "@/server/services/settings";
import { parseBusinessDateTime } from "@/lib/time";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import { formatServiceTypeLabel } from "@/lib/services-catalog";
import { VehicleCard } from "@/components/vehicle/vehicle-card";
import { CatalogFilters } from "@/components/vehicle/catalog-filters";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const activeParamCount = Object.keys(sp).filter(
    (k) => k !== "page" && Boolean(sp[k])
  ).length;

  return {
    title: "Browse Vehicles",
    description:
      "Filter cars, SUVs, vans, and luxury vehicles across Sri Lanka by city, seats, price, and driver option.",
    alternates: { canonical: "/vehicles" },
    ...(activeParamCount > 2 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function VehiclesCatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const flat: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(sp)) {
    flat[k] = Array.isArray(v) ? v[0] : v;
  }

  const parsed = catalogFilterSchema.safeParse(flat);
  const filters = parsed.success
    ? parsed.data
    : { sort: "recommended" as const, page: 1 };

  const [cities, settings] = await Promise.all([
    prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, region: true },
    }),
    getSettings(prisma),
  ]);

  let startTime: Date | undefined;
  let endTime: Date | undefined;
  if (filters.startTime && filters.endTime) {
    try {
      startTime = parseBusinessDateTime(filters.startTime, settings.timezone);
      endTime = parseBusinessDateTime(filters.endTime, settings.timezone);
    } catch {
      startTime = undefined;
      endTime = undefined;
    }
  }

  const catalog = await searchVehicles(prisma, {
    q: filters.q,
    vehicleType: filters.vehicleType,
    serviceType: filters.serviceType,
    cityId: filters.cityId,
    seats: filters.seats,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    startTime,
    endTime,
    sort: filters.sort,
    page: filters.page,
    pageSize: 24,
  });

  // Build active filter chips (CAT-07 / §8.4)
  const chips: Array<{ key: string; label: string }> = [];
  if (filters.q) {
    chips.push({ key: "q", label: `Search: ${filters.q}` });
  }
  if (filters.serviceType) {
    chips.push({
      key: "serviceType",
      label: formatServiceTypeLabel(filters.serviceType),
    });
  }
  if (filters.vehicleType) {
    chips.push({
      key: "vehicleType",
      label: VEHICLE_TYPE_LABELS[filters.vehicleType],
    });
  }
  if (filters.cityId) {
    const c = cities.find((city) => city.id === filters.cityId);
    if (c) chips.push({ key: "cityId", label: `City: ${c.name}` });
  }
  if (filters.seats) {
    chips.push({ key: "seats", label: `${filters.seats}+ seats` });
  }
  if (filters.minPrice !== undefined) {
    chips.push({
      key: "minPrice",
      label: `Min ${filters.minPrice} ${settings.currency}`,
    });
  }
  if (filters.maxPrice !== undefined) {
    chips.push({
      key: "maxPrice",
      label: `Max ${filters.maxPrice} ${settings.currency}`,
    });
  }
  if (filters.startTime && filters.endTime) {
    chips.push({ key: "startTime", label: "Dates filtered" });
  }

  function removeChipHref(chipKey: string): string {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(flat)) {
      if (!v || k === chipKey || (chipKey === "startTime" && k === "endTime")) {
        continue;
      }
      next.set(k, v);
    }
    const qs = next.toString();
    return qs ? `/vehicles?${qs}` : "/vehicles";
  }

  const carryParams = new URLSearchParams();
  if (filters.serviceType) carryParams.set("serviceType", filters.serviceType);
  if (filters.cityId) carryParams.set("startCityId", filters.cityId);
  if (filters.startTime) carryParams.set("startTime", filters.startTime);
  if (filters.endTime) carryParams.set("endTime", filters.endTime);
  const querySuffix = carryParams.toString() ? `?${carryParams.toString()}` : "";

  return (
    <div className="bg-surface">
      <section className="border-b border-white/10 bg-charcoal py-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Verified Sri Lanka Fleet
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
            Available Vehicles
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            Showing{" "}
            <span className="font-mono font-semibold tabular-nums text-brand">
              {catalog.total}
            </span>{" "}
            verified vehicle{catalog.total === 1 ? "" : "s"} ready for instant
            booking
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

      {chips.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <Link
              key={chip.key}
              href={removeChipHref(chip.key)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
            >
              <span>{chip.label}</span>
              <X className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          ))}
          <Link
            href="/vehicles"
            className="px-2 py-1 text-xs font-medium text-ink-secondary underline hover:text-ink"
          >
            Clear filters
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-8 lg:flex-row">
        <Suspense fallback={null}>
          <CatalogFilters cities={cities} />
        </Suspense>

        <div className="flex-1">
          {catalog.items.length === 0 ? (
            <EmptyState
              icon={<Car className="h-6 w-6" />}
              title="No vehicles match these filters"
              description="Try widening your price range, clearing the date filter, or choosing another city."
              actionLabel="Clear filters"
              actionHref="/vehicles"
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {catalog.items.map((v) => (
                  <VehicleCard key={v.id} vehicle={v} querySuffix={querySuffix} />
                ))}
              </div>

              {catalog.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  {Array.from({ length: catalog.totalPages }, (_, i) => i + 1).map(
                    (p) => {
                      const next = new URLSearchParams();
                      for (const [k, v] of Object.entries(flat)) {
                        if (v) next.set(k, v);
                      }
                      next.set("page", String(p));
                      return (
                        <Button
                          key={p}
                          asChild
                          variant={p === catalog.page ? "primary" : "outline"}
                          size="sm"
                        >
                          <Link href={`/vehicles?${next.toString()}`}>{p}</Link>
                        </Button>
                      );
                    }
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
