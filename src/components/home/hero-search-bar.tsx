"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Car,
  Clock,
  Crown,
  MapPin,
  Plane,
  Search,
  UserCheck,
} from "lucide-react";
import type { ServiceType } from "@prisma/client";
import { Button } from "@/components/ui/button";

export interface HeroCityOption {
  id: string;
  name: string;
  slug: string;
}

const SERVICE_TABS: Array<{
  type: ServiceType;
  label: string;
  icon: "driver" | "self" | "airport" | "wedding";
}> = [
  { type: "WITH_DRIVER", label: "With Driver", icon: "driver" },
  { type: "WITHOUT_DRIVER", label: "Rent a Vehicle", icon: "self" },
  { type: "AIRPORT_TRANSFER", label: "Airport Transfer", icon: "airport" },
  { type: "WEDDING_EVENT", label: "Wedding & Event", icon: "wedding" },
];

function formatDateInput(offsetDays: number): string {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function HeroSearchBar({ cities }: { cities: HeroCityOption[] }) {
  const router = useRouter();
  const [serviceType, setServiceType] =
    React.useState<ServiceType>("WITH_DRIVER");
  const [cityId, setCityId] = React.useState("");
  const [pickupDate, setPickupDate] = React.useState("");
  const [pickupTime, setPickupTime] = React.useState("09:00");
  const [dropoffDate, setDropoffDate] = React.useState("");
  const [dropoffTime, setDropoffTime] = React.useState("18:00");

  React.useEffect(() => {
    setPickupDate(formatDateInput(1));
    setDropoffDate(formatDateInput(3));
  }, []);

  function renderIcon(kind: "driver" | "self" | "airport" | "wedding") {
    if (kind === "driver") {
      return <UserCheck className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
    }
    if (kind === "self") {
      return <Car className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
    }
    if (kind === "airport") {
      return <Plane className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
    }
    return <Crown className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />;
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    params.set("serviceType", serviceType);
    if (cityId) params.set("cityId", cityId);
    if (pickupDate && dropoffDate) {
      params.set("startTime", `${pickupDate}T${pickupTime || "09:00"}`);
      params.set("endTime", `${dropoffDate}T${dropoffTime || "18:00"}`);
    }
    router.push(`/vehicles?${params.toString()}`);
  }

  return (
    <div className="w-full">
      {/* Service Tabs sitting flush on top of search bar */}
      <div
        role="tablist"
        aria-label="Choose rental service"
        className="grid w-full grid-cols-2 gap-1 rounded-t-2xl bg-charcoal/85 p-1.5 backdrop-blur-md sm:inline-flex sm:w-auto sm:flex-wrap sm:items-end"
      >
        {SERVICE_TABS.map((tab) => {
          const active = serviceType === tab.type;
          return (
            <button
              key={tab.type}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setServiceType(tab.type)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:justify-start sm:gap-2 sm:px-4 sm:text-sm ${
                active
                  ? "bg-white text-ink shadow-xs"
                  : "text-slate-200 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className={active ? "text-primary" : "text-brand"}>
                {renderIcon(tab.icon)}
              </span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main White Search Card */}
      <form
        onSubmit={handleSearch}
        className="rounded-b-2xl border border-border bg-white p-4 shadow-[0_18px_45px_rgba(15,23,42,0.14)] sm:rounded-tr-2xl sm:p-5"
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-[1.35fr_1fr_0.85fr_1fr_0.85fr_auto] lg:items-end">
          {/* Pick-up Location */}
          <div className="col-span-2 lg:col-span-1">
            <label
              htmlFor="hero-pickup-city"
              className="mb-1.5 block text-xs font-semibold text-ink-secondary"
            >
              Pick-up Location
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <select
                id="hero-pickup-city"
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="h-11 w-full appearance-none rounded-xl border border-border bg-surface pl-9 pr-8 text-sm font-medium text-ink transition-colors focus:border-brand focus:bg-white focus:outline-none"
              >
                <option value="">All Sri Lanka cities</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pick-up Date */}
          <div>
            <label
              htmlFor="hero-pickup-date"
              className="mb-1.5 block text-xs font-semibold text-ink-secondary"
            >
              Pick-up Date
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="hero-pickup-date"
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm font-medium text-ink transition-colors focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Pick-up Time */}
          <div>
            <label
              htmlFor="hero-pickup-time"
              className="mb-1.5 block text-xs font-semibold text-ink-secondary"
            >
              Pick-up Time
            </label>
            <div className="relative">
              <Clock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="hero-pickup-time"
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface pl-9 pr-2.5 text-sm font-medium text-ink transition-colors focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Drop-off Date */}
          <div>
            <label
              htmlFor="hero-dropoff-date"
              className="mb-1.5 block text-xs font-semibold text-ink-secondary"
            >
              Drop-off Date
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="hero-dropoff-date"
                type="date"
                value={dropoffDate}
                onChange={(e) => setDropoffDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm font-medium text-ink transition-colors focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Drop-off Time */}
          <div>
            <label
              htmlFor="hero-dropoff-time"
              className="mb-1.5 block text-xs font-semibold text-ink-secondary"
            >
              Drop-off Time
            </label>
            <div className="relative">
              <Clock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="hero-dropoff-time"
                type="time"
                value={dropoffTime}
                onChange={(e) => setDropoffTime(e.target.value)}
                className="h-11 w-full rounded-xl border border-border bg-surface pl-9 pr-2.5 text-sm font-medium text-ink transition-colors focus:border-brand focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Search CTA */}
          <Button
            type="submit"
            variant="cta"
            className="col-span-2 h-11 w-full rounded-xl px-6 text-sm font-bold lg:col-span-1 lg:w-auto"
          >
            <Search className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Search Cars</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
