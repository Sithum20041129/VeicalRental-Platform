import Link from "next/link";
import {
  BarChart3,
  BookOpenCheck,
  Car,
  ClipboardList,
  DollarSign,
  Layers,
  LayoutDashboard,
  MapPin,
  Settings,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageRole(["ADMIN"], "/admin");
  const pendingPricingCount = await prisma.pricingRequest.count({
    where: { status: "PENDING" },
  });

  const navItems = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/users", label: "Users & Promote", icon: Users },
    { href: "/admin/drivers", label: "Drivers", icon: Car },
    { href: "/admin/bookings", label: "Bookings", icon: BookOpenCheck },
    {
      href: "/admin/pricing",
      label: "Pricing",
      icon: DollarSign,
      badge: pendingPricingCount > 0 ? pendingPricingCount : undefined,
    },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/admin/cities", label: "Cities", icon: MapPin },
    { href: "/admin/services", label: "Services", icon: Layers },
    { href: "/admin/settings", label: "Settings", icon: Settings },
    { href: "/admin/audit-log", label: "Audit Log", icon: ClipboardList },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="lg:w-60 lg:shrink-0">
          <div className="rounded-2xl border border-border bg-white p-3 shadow-xs">
            <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-primary">
              Admin Console
            </p>
            <nav
              aria-label="Admin navigation"
              className="flex flex-wrap gap-1 lg:flex-col"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-semibold text-ink hover:bg-blue-50 hover:text-primary"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
