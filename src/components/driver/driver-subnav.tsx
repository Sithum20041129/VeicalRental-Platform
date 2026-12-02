"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarOff, Car, LayoutDashboard, MapPin } from "lucide-react";

const DASHBOARD_SUBNAV = [
  { href: "/driver", label: "Overview", icon: LayoutDashboard },
  { href: "/driver/vehicle", label: "Vehicles", icon: Car },
  { href: "/driver/profile", label: "Profile & Cities", icon: MapPin },
  { href: "/driver/availability", label: "Block-outs", icon: CalendarOff },
] as const;

export function DriverDashboardSubnav() {
  const pathname = usePathname();

  const showSubnav =
    pathname === "/driver" ||
    pathname.startsWith("/driver/vehicle") ||
    pathname.startsWith("/driver/profile") ||
    pathname.startsWith("/driver/availability");

  if (!showSubnav) return null;

  return (
    <div className="sticky top-[72px] z-30 mb-6 flex items-center gap-1 overflow-x-auto rounded-2xl border border-border bg-card/95 p-1.5 shadow-[0_2px_10px_rgba(17,24,39,0.05)] backdrop-blur-sm">
      {DASHBOARD_SUBNAV.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/driver"
            ? pathname === "/driver"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex h-9 flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors sm:text-sm ${
              active
                ? "bg-charcoal text-white"
                : "text-ink-secondary hover:bg-raised hover:text-ink"
            }`}
          >
            <Icon
              className={`h-4 w-4 ${active ? "text-brand" : "text-ink-muted"}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
