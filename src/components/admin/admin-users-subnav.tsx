"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const USERS_SUBNAV = [
  { href: "/admin/users", label: "Customers" },
  { href: "/admin/drivers", label: "Drivers" },
] as const;

export function AdminUsersSubnav() {
  const pathname = usePathname();

  const showSubnav =
    pathname.startsWith("/admin/users") ||
    pathname.startsWith("/admin/drivers");

  if (!showSubnav) return null;

  return (
    <div className="sticky top-20 z-30 mb-6 flex items-center justify-between gap-1 overflow-x-auto rounded-2xl border border-border bg-card/95 p-1.5 shadow-[0_1px_2px_rgba(31,27,22,0.05)] backdrop-blur-sm">
      {USERS_SUBNAV.map((item) => {
        const active = pathname.startsWith(item.href);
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
