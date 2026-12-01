"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const DASHBOARD_SUBNAV = [
  { href: "/driver", label: "Overview" },
  { href: "/driver/vehicle", label: "Vehicle" },
  { href: "/driver/profile", label: "Profile & Cities" },
  { href: "/driver/availability", label: "Block-outs" },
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
    <div className="sticky top-20 z-30 mb-6 flex items-center justify-between gap-1 overflow-x-auto rounded-2xl border border-border bg-card/95 p-1.5 shadow-[0_1px_2px_rgba(31,27,22,0.05)] backdrop-blur-sm">
      {DASHBOARD_SUBNAV.map((item) => {
        const active =
          item.href === "/driver"
            ? pathname === "/driver"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex h-9 flex-1 shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-3 text-sm transition-colors duration-150 ease-smooth ${
              active
                ? "bg-primary font-medium text-primary-foreground"
                : "font-normal text-ink-secondary hover:bg-raised hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
