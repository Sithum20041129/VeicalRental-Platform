"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Compass, Settings } from "lucide-react";

const TABS = [
  { href: "/account/bookings", label: "My Bookings", icon: CalendarCheck },
  { href: "/account", label: "Account Settings", icon: Settings },
  { href: "/vehicles", label: "Browse Vehicles", icon: Compass },
] as const;

export function CustomerSubnav() {
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
      {TABS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/account"
            ? pathname === "/account"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              active
                ? "bg-brand text-charcoal"
                : "bg-white/10 text-slate-200 hover:bg-white/15 hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
