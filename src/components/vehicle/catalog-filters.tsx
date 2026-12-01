"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CityCombobox, type CityOption } from "@/components/ui/city-combobox";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import { PLATFORM_SERVICES_LIST } from "@/lib/services-catalog";
import type { VehicleType } from "@prisma/client";

const VEHICLE_TYPES: VehicleType[] = [
  "COMPACT",
  "SEDAN",
  "SUV",
  "VAN",
  "LUXURY",
  "MINI_BUS",
];

export function CatalogFilters({ cities }: { cities: CityOption[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const vehicleType = searchParams.get("vehicleType") ?? "";
  const serviceType = searchParams.get("serviceType") ?? "";
  const cityId = searchParams.get("cityId") ?? "";
  const seats = searchParams.get("seats") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const startTime = searchParams.get("startTime") ?? "";
  const endTime = searchParams.get("endTime") ?? "";
  const sort = searchParams.get("sort") ?? "recommended";

  function updateParam(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    for (const [k, v] of Object.entries(updates)) {
      if (!v) params.delete(k);
      else params.set(k, v);
    }
    const qs = params.toString();
    router.push(qs ? `/vehicles?${qs}` : "/vehicles");
  }

  function clearAll() {
    router.push("/vehicles");
    setMobileOpen(false);
  }

  const filterBody = (
    <div className="space-y-5">
      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Service type
        </label>
        <div className="grid grid-cols-1 gap-1.5">
          {[
            { value: "", label: "All services" },
            ...PLATFORM_SERVICES_LIST.map((s) => ({
              value: s.type,
              label: s.title,
            })),
          ].map((opt) => (
            <button
              key={opt.value || "all"}
              type="button"
              onClick={() => updateParam({ serviceType: opt.value || null })}
              className={`rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors ${
                serviceType === opt.value
                  ? "border-brand bg-brand-soft font-semibold text-ink"
                  : "border-border bg-card text-ink hover:bg-raised"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Vehicle type
        </label>
        <Select
          value={vehicleType}
          onChange={(e) => updateParam({ vehicleType: e.target.value || null })}
        >
          <option value="">All types</option>
          {VEHICLE_TYPES.map((vt) => (
            <option key={vt} value={vt}>
              {VEHICLE_TYPE_LABELS[vt]}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Operating city
        </label>
        <CityCombobox
          cities={cities}
          value={cityId}
          onChange={(val) => updateParam({ cityId: val || null })}
          placeholder="Any city"
        />
        {cityId && (
          <button
            type="button"
            onClick={() => updateParam({ cityId: null })}
            className="mt-1 text-xs font-medium text-primary hover:underline"
          >
            Clear city
          </button>
        )}
      </div>

      <div>
        <label
          htmlFor="filter-seats"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500"
        >
          Minimum seats
        </label>
        <Select
          id="filter-seats"
          value={seats}
          onChange={(e) => updateParam({ seats: e.target.value || null })}
        >
          <option value="">Any seats</option>
          <option value="4">4+ seats</option>
          <option value="5">5+ seats</option>
          <option value="7">7+ seats</option>
          <option value="9">9+ seats</option>
          <option value="15">15+ seats</option>
        </Select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Daily price range (LKR)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateParam({ minPrice: e.target.value || null })}
          />
          <Input
            type="number"
            min={0}
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParam({ maxPrice: e.target.value || null })}
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500">
          Available dates (optional)
        </label>
        <div className="space-y-2">
          <Input
            type="datetime-local"
            aria-label="Pickup date and time"
            value={startTime}
            onChange={(e) => updateParam({ startTime: e.target.value || null })}
          />
          <Input
            type="datetime-local"
            aria-label="Return date and time"
            value={endTime}
            onChange={(e) => updateParam({ endTime: e.target.value || null })}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="filter-sort"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-500"
        >
          Sort by
        </label>
        <Select
          id="filter-sort"
          value={sort}
          onChange={(e) => updateParam({ sort: e.target.value })}
        >
          <option value="recommended">Recommended</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="newest">Newest</option>
        </Select>
      </div>

      <Button type="button" variant="outline" className="w-full" onClick={clearAll}>
        Clear all filters
      </Button>
    </div>
  );

  return (
    <>
      <div className="mb-4 flex items-center justify-between lg:hidden">
        <Button
          type="button"
          variant="outline"
          onClick={() => setMobileOpen(true)}
        >
          <Filter className="h-4 w-4" aria-hidden="true" />
          Filters &amp; Sort
        </Button>
      </div>

      <aside className="hidden lg:block lg:w-72 lg:shrink-0">
        <div className="sticky top-20 rounded-2xl border border-border bg-white p-5 shadow-sm">
          <h2 className="font-heading text-lg font-bold text-ink mb-4">
            Filter vehicles
          </h2>
          {filterBody}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white lg:hidden">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="font-heading text-lg font-bold text-ink">
              Filter vehicles
            </h2>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-2 hover:bg-slate-100"
              aria-label="Close filters"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">{filterBody}</div>
          <div className="border-t border-border p-4">
            <Button
              type="button"
              variant="primary"
              className="w-full"
              onClick={() => setMobileOpen(false)}
            >
              Show results
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
