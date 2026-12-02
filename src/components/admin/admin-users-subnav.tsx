"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Car, Users } from "lucide-react";

const USERS_SUBNAV = [
  { href: "/admin/users", label: "Customers", icon: Users },
  { href: "/admin/drivers", label: "Drivers", icon: Car },
] as const;

export function AdminUsersSubnav() {
  const pathname = usePathname();

  const showSubnav =
    pathname.startsWith("/admin/users") ||
    pathname.startsWith("/admin/drivers");

  if (!showSubnav) return null;

  return (
    <div className="sticky top-[72px] z-30 mb-6 flex items-center gap-1 overflow-x-auto rounded-2xl border border-border bg-card/95 p-1.5 shadow-[0_2px_10px_rgba(17,24,39,0.05)] backdrop-blur-sm">
      {USERS_SUBNAV.map((item) => {
        const Icon = item.icon;
        const active = pathname.startsWith(item.href);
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
