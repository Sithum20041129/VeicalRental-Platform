"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClock,
  CalendarOff,
  Car,
  DollarSign,
  LayoutDashboard,
  MapPin,
} from "lucide-react";

interface DriverNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: number;
  exact?: boolean;
}

export function DriverShellNav({
  displayName,
  photoUrl,
  isProfileComplete,
  onboardingStep,
  vehicleCount,
  activeTripsCount,
  pendingPricingCount,
}: {
  displayName: string;
  photoUrl: string | null;
  isProfileComplete: boolean;
  onboardingStep: number;
  vehicleCount: number;
  activeTripsCount: number;
  pendingPricingCount: number;
}) {
  const pathname = usePathname();

  const groups: Array<{ label: string; items: DriverNavItem[] }> = [
    {
      label: "Dispatch",
      items: [
        {
          href: "/driver",
          label: "Overview",
          icon: LayoutDashboard,
          exact: true,
        },
        {
          href: "/driver/trips",
          label: "My Trips",
          icon: CalendarClock,
          badge: activeTripsCount > 0 ? activeTripsCount : undefined,
        },
        {
          href: "/driver/availability",
          label: "Block-outs",
          icon: CalendarOff,
        },
      ],
    },
    {
      label: "Fleet & Rates",
      items: [
        {
          href: "/driver/vehicle",
          label: "My Fleet",
          icon: Car,
          badge: vehicleCount > 0 ? vehicleCount : undefined,
        },
        {
          href: "/driver/pricing",
          label: "Custom Pricing",
          icon: DollarSign,
          badge: pendingPricingCount > 0 ? pendingPricingCount : undefined,
        },
        {
          href: "/driver/profile",
          label: "Profile & Cities",
          icon: MapPin,
        },
      ],
    },
  ];

  const allItems = groups.flatMap((g) => g.items);

  const isActive = (item: DriverNavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "DR";

  return (
    <>
      {/* Mobile / Tablet compact driver header + horizontal nav */}
      <div className="mb-5 space-y-3 lg:hidden no-print">
        <div className="flex items-center justify-between gap-3 rounded-xl bg-charcoal px-4 py-3 text-white">
          <div className="flex min-w-0 items-center gap-3">
            {photoUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={photoUrl}
                alt={displayName}
                className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-white/20"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/20 font-mono text-xs font-semibold text-brand">
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {displayName}
              </p>
              <p className="text-[11px] text-slate-400">
                {vehicleCount} vehicle{vehicleCount === 1 ? "" : "s"} registered
              </p>
            </div>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium ${
              isProfileComplete
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-brand/20 text-brand"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isProfileComplete ? "bg-emerald-400" : "bg-brand"
              }`}
            />
            {isProfileComplete ? "Live" : `Step ${onboardingStep}/4`}
          </span>
        </div>

        <nav
          aria-label="Driver navigation"
          className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-white p-1.5 shadow-[0_1px_4px_rgba(17,24,39,0.04)]"
        >
          {allItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-xs font-medium transition-colors ${
                  active
                    ? "bg-charcoal text-white"
                    : "text-ink-secondary hover:bg-raised hover:text-ink"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-brand" : "text-ink-muted"}`}
                  strokeWidth={1.6}
                />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                      active
                        ? "bg-brand text-charcoal"
                        : "bg-brand-soft text-primary"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:block no-print">
        <div className="sticky top-[88px] rounded-2xl bg-charcoal p-4 text-slate-200 shadow-sm">
          {/* Driver Profile Identity */}
          <div className="border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              {photoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={photoUrl}
                  alt={displayName}
                  className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/20 font-mono text-xs font-semibold text-brand">
                  {initials}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {displayName}
                </p>
                <p className="text-xs text-slate-400">Chauffeur portal</p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-2 text-xs">
              <span className="text-slate-400">Account status</span>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  isProfileComplete ? "text-emerald-300" : "text-brand"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isProfileComplete ? "bg-emerald-400" : "bg-brand"
                  }`}
                />
                {isProfileComplete ? "Live" : `Step ${onboardingStep}/4`}
              </span>
            </div>
          </div>

          <nav aria-label="Driver sidebar" className="mt-4 space-y-5">
            {groups.map((group) => (
              <div key={group.label}>
                <p className="px-2.5 pb-1.5 text-xs font-medium text-slate-400">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex h-9 items-center justify-between rounded-lg px-2.5 text-sm font-medium transition-colors ${
                          active
                            ? "bg-white/10 text-white"
                            : "text-slate-300 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              active ? "text-brand" : "text-slate-400"
                            }`}
                            strokeWidth={1.6}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                              item.href === "/driver/trips"
                                ? "bg-brand text-charcoal"
                                : "bg-white/10 text-slate-200"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}
