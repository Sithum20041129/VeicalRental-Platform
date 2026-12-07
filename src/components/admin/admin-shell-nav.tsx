"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarRange,
  Car,
  DollarSign,
  LayoutDashboard,
  MapPin,
  Settings,
  Sliders,
  Users,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: number;
  exact?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

export function AdminShellNav({
  pendingPricingCount,
  activeTripsCount,
}: {
  pendingPricingCount: number;
  activeTripsCount: number;
}) {
  const pathname = usePathname();

  const groups: NavGroup[] = [
    {
      label: "Operations",
      items: [
        {
          href: "/admin",
          label: "Overview",
          icon: LayoutDashboard,
          exact: true,
        },
        {
          href: "/admin/bookings",
          label: "Bookings",
          icon: CalendarRange,
          badge: activeTripsCount > 0 ? activeTripsCount : undefined,
        },
        {
          href: "/admin/analytics",
          label: "Analytics",
          icon: BarChart3,
        },
      ],
    },
    {
      label: "Fleet & People",
      items: [
        {
          href: "/admin/drivers",
          label: "Drivers & Fleet",
          icon: Car,
        },
        {
          href: "/admin/users",
          label: "Customers",
          icon: Users,
        },
        {
          href: "/admin/pricing",
          label: "Pricing",
          icon: DollarSign,
          badge: pendingPricingCount > 0 ? pendingPricingCount : undefined,
        },
      ],
    },
    {
      label: "Platform",
      items: [
        {
          href: "/admin/services",
          label: "Services",
          icon: Sliders,
        },
        {
          href: "/admin/cities",
          label: "Cities",
          icon: MapPin,
        },
        {
          href: "/admin/settings",
          label: "Settings",
          icon: Settings,
        },
      ],
    },
  ];

  const allItems = groups.flatMap((g) => g.items);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <>
      {/* Mobile / Tablet horizontal nav strip */}
      <nav
        aria-label="Admin navigation"
        className="mb-5 flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-white p-1.5 shadow-[0_1px_4px_rgba(17,24,39,0.04)] lg:hidden"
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

      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:block">
        <div className="sticky top-[88px] rounded-2xl bg-charcoal p-4 text-slate-200 shadow-sm">
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div>
              <p className="text-sm font-semibold text-white">Dispatch Desk</p>
              <p className="text-xs text-slate-400">Admin workspace</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Live
            </span>
          </div>

          <nav aria-label="Admin sidebar" className="mt-4 space-y-5">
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
                              item.href === "/admin/pricing"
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
