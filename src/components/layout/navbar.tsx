"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Car,
  Compass,
  CalendarCheck,
  User,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  ChevronDown,
  Settings,
  UserCheck,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/server/actions/auth";
import {
  DEFAULT_SITE_SERVICES,
  type SiteService,
} from "@/server/services/site-services";
import type { Role } from "@prisma/client";

export interface NavbarUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  photoUrl?: string | null;
}

export interface AdminNotificationItem {
  id: string;
  message: string;
  href: string;
  actionLabel: string;
  tone?: "warning" | "danger";
}

const DRIVER_NAV = [
  { href: "/driver", label: "Dashboard" },
  { href: "/driver/trips", label: "My Trips" },
  { href: "/driver/pricing", label: "Pricing" },
] as const;

const ADMIN_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/pricing", label: "Pricing" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/cities", label: "Cities" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/audit-log", label: "Audit log" },
] as const;

export function Navbar({
  user,
  services = DEFAULT_SITE_SERVICES,
  pendingPricingCount = 0,
  adminNotifications = [],
  driverBadges = { trips: 0, pricing: 0 },
}: {
  user: NavbarUser | null;
  services?: SiteService[];
  pendingPricingCount?: number;
  adminNotifications?: AdminNotificationItem[];
  driverBadges?: { trips: number; pricing: number };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [servicesOpen, setServicesOpen] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const servicesRef = React.useRef<HTMLDivElement>(null);
  const accountRef = React.useRef<HTMLDivElement>(null);
  const desktopNotificationsRef = React.useRef<HTMLDivElement>(null);
  const mobileNotificationsRef = React.useRef<HTMLDivElement>(null);

  // Close menus automatically on navigation
  React.useEffect(() => {
    setMobileOpen(false);
    setServicesOpen(false);
    setAccountOpen(false);
    setNotificationsOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (servicesRef.current && !servicesRef.current.contains(target)) {
        setServicesOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(target)) {
        setAccountOpen(false);
      }
      const inDesktopBell = desktopNotificationsRef.current?.contains(target);
      const inMobileBell = mobileNotificationsRef.current?.contains(target);
      if (!inDesktopBell && !inMobileBell) {
        setNotificationsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setServicesOpen(false);
        setAccountOpen(false);
        setNotificationsOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleLogout() {
    await logoutAction();
    setAccountOpen(false);
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  const isDriverArea = pathname.startsWith("/driver");
  const isAdminArea =
    pathname.startsWith("/admin") ||
    (user?.role === "ADMIN" && pathname.startsWith("/account"));
  const isPortalArea = isDriverArea || isAdminArea;
  const isServicesActive = services.some((item) =>
    pathname.startsWith(item.href.split("?")[0])
  );

  function renderNotificationsMenu() {
    return (
      <div
        role="menu"
        className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] max-w-80 rounded-xl border border-border bg-card p-2 text-ink shadow-[0_14px_32px_rgba(15,23,42,0.22)] z-50"
      >
        <p className="px-2 py-1.5 text-xs font-semibold text-ink-muted">
          Notifications
        </p>
        {adminNotifications.length === 0 ? (
          <p className="px-2 py-3 text-sm text-ink-secondary">
            No notifications right now
          </p>
        ) : (
          <div className="divide-y divide-border">
            {adminNotifications.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                role="menuitem"
                onClick={() => setNotificationsOpen(false)}
                className="flex items-start justify-between gap-3 rounded-lg px-2 py-2.5 text-xs transition-colors hover:bg-raised"
              >
                <span
                  className={
                    item.tone === "danger" ? "text-danger" : "text-ink"
                  }
                >
                  {item.message}
                </span>
                <span className="shrink-0 font-semibold text-primary">
                  {item.actionLabel}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {/* Main Sticky Dark Charcoal Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-charcoal text-white shadow-sm no-print">
        <div
          className={`flex h-[68px] w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 ${
            isPortalArea ? "" : "mx-auto max-w-7xl"
          }`}
        >
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 group"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-brand/40 bg-brand/10 text-brand transition-colors group-hover:bg-brand group-hover:text-charcoal">
              <Car className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="text-lg font-bold leading-none tracking-tight text-white">
                Ride<span className="text-brand">Flow</span>
              </span>
              <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.22em] text-slate-400">
                Vehicle Rental
              </span>
            </div>
          </Link>

          {/* Desktop Center Navigation (switches cleanly at lg so tablets never crowd) */}
          <nav
            aria-label="Main navigation"
            className={`hidden min-w-0 flex-1 items-center lg:flex ${
              isAdminArea
                ? "justify-center gap-1 xl:gap-2 overflow-x-auto"
                : isDriverArea
                  ? "justify-center gap-2 overflow-x-auto"
                  : "justify-center gap-5 xl:gap-7"
            }`}
          >
            {isAdminArea ? (
              ADMIN_NAV.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : item.href === "/admin/users"
                      ? pathname.startsWith("/admin/users") ||
                        pathname.startsWith("/admin/drivers")
                      : pathname.startsWith(item.href);
                const showBadge =
                  item.href === "/admin/pricing" && pendingPricingCount > 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm transition-colors duration-150 ${
                      active
                        ? "bg-brand font-semibold text-charcoal"
                        : "font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                    {showBadge && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                          active
                            ? "bg-charcoal/15 text-charcoal"
                            : "bg-brand text-charcoal"
                        }`}
                      >
                        {pendingPricingCount}
                      </span>
                    )}
                  </Link>
                );
              })
            ) : isDriverArea ? (
              DRIVER_NAV.map((item) => {
                const active =
                  item.href === "/driver"
                    ? pathname === "/driver" ||
                      pathname.startsWith("/driver/vehicle") ||
                      pathname.startsWith("/driver/profile") ||
                      pathname.startsWith("/driver/availability")
                    : pathname.startsWith(item.href);
                const badgeCount =
                  item.href === "/driver/trips"
                    ? driverBadges.trips
                    : item.href === "/driver/pricing"
                      ? driverBadges.pricing
                      : 0;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition-colors duration-150 ${
                      active
                        ? "bg-brand font-semibold text-charcoal"
                        : "font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                    {badgeCount > 0 && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                          active
                            ? "bg-charcoal/15 text-charcoal"
                            : "bg-brand text-charcoal"
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </Link>
                );
              })
            ) : (
              <>
                <Link
                  href="/"
                  className={`whitespace-nowrap py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    pathname === "/"
                      ? "border-b-2 border-brand text-brand"
                      : "text-slate-200 hover:text-brand"
                  }`}
                >
                  Home
                </Link>

                <Link
                  href="/vehicles"
                  className={`whitespace-nowrap py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    pathname.startsWith("/vehicles")
                      ? "border-b-2 border-brand text-brand"
                      : "text-slate-200 hover:text-brand"
                  }`}
                >
                  Vehicles
                </Link>

                {/* Services dropdown */}
                <div className="relative" ref={servicesRef}>
                  <button
                    type="button"
                    onClick={() => setServicesOpen((v) => !v)}
                    aria-expanded={servicesOpen}
                    aria-haspopup="menu"
                    className={`inline-flex items-center gap-1 whitespace-nowrap py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
                      isServicesActive
                        ? "border-b-2 border-brand text-brand"
                        : "text-slate-200 hover:text-brand"
                    }`}
                  >
                    <span>Services</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        servicesOpen ? "rotate-180 text-brand" : ""
                      }`}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </button>

                  {servicesOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-full mt-3 w-64 rounded-xl border border-border bg-card p-2 text-ink shadow-[0_14px_32px_rgba(15,23,42,0.18)]"
                    >
                      {services.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          role="menuitem"
                          onClick={() => setServicesOpen(false)}
                          className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-raised"
                        >
                          <div className="text-sm font-semibold text-ink">
                            {item.title}
                          </div>
                          <div className="mt-0.5 text-xs text-ink-muted line-clamp-2">
                            {item.description}
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  href="/how-it-works"
                  className={`whitespace-nowrap py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    pathname.startsWith("/how-it-works")
                      ? "border-b-2 border-brand text-brand"
                      : "text-slate-200 hover:text-brand"
                  }`}
                >
                  How It Works
                </Link>

                <Link
                  href="/become-a-driver"
                  className={`whitespace-nowrap py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    pathname.startsWith("/become-a-driver")
                      ? "border-b-2 border-brand text-brand"
                      : "text-slate-200 hover:text-brand"
                  }`}
                >
                  List Vehicle
                </Link>

                <Link
                  href="/contact"
                  className={`whitespace-nowrap py-1 text-xs font-semibold uppercase tracking-wider transition-colors ${
                    pathname.startsWith("/contact")
                      ? "border-b-2 border-brand text-brand"
                      : "text-slate-200 hover:text-brand"
                  }`}
                >
                  Contact
                </Link>
              </>
            )}
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            {!user ? (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 whitespace-nowrap px-2 py-1 text-xs font-medium text-slate-200 transition-colors hover:text-brand"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white">
                    <User className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span>Sign In / Register</span>
                </Link>
                <Button asChild variant="cta" size="sm">
                  <Link href="/vehicles">Book Now</Link>
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                {!isPortalArea && (
                  <Button asChild variant="cta" size="sm">
                    <Link
                      href={
                        user.role === "ADMIN"
                          ? "/admin"
                          : user.role === "DRIVER"
                            ? "/driver"
                            : "/account/bookings"
                      }
                    >
                      {user.role === "ADMIN"
                        ? "Admin Panel"
                        : user.role === "DRIVER"
                          ? "Driver Hub"
                          : "My Bookings"}
                    </Link>
                  </Button>
                )}

                {user.role === "ADMIN" && (
                  <div className="relative" ref={desktopNotificationsRef}>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen((v) => !v)}
                      aria-expanded={notificationsOpen}
                      aria-haspopup="menu"
                      aria-label="Notifications"
                      className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
                    >
                      <Bell
                        className="h-4 w-4"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      {adminNotifications.length > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 font-mono text-[10px] font-bold tabular-nums text-charcoal">
                          {adminNotifications.length}
                        </span>
                      )}
                    </button>
                    {notificationsOpen && renderNotificationsMenu()}
                  </div>
                )}

                {/* Profile Photo / Icon Dropdown (Account name inside dropdown) */}
                <div className="relative" ref={accountRef}>
                  <button
                    type="button"
                    onClick={() => setAccountOpen((v) => !v)}
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    aria-label={user.name}
                    title={user.name}
                    className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:border-brand hover:bg-white/15"
                  >
                    {user.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.photoUrl}
                        alt={user.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-4 w-4 text-slate-200" strokeWidth={1.75} aria-hidden="true" />
                    )}
                  </button>

                  {accountOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-border bg-card p-1.5 text-ink shadow-[0_14px_32px_rgba(15,23,42,0.18)]"
                    >
                      <div className="mb-1 border-b border-border px-3 py-2">
                        <p className="truncate text-sm font-semibold text-ink">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-ink-muted">
                          {user.email}
                        </p>
                      </div>
                      {user.role === "ADMIN" && (
                        <Link
                          href="/admin"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-raised"
                        >
                          <ShieldCheck className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                          <span>Admin dashboard</span>
                        </Link>
                      )}

                      {user.role === "DRIVER" && (
                        <Link
                          href="/driver"
                          role="menuitem"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-raised"
                        >
                          <Car className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                          <span>Driver portal</span>
                        </Link>
                      )}

                      <Link
                        href="/account/bookings"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-raised"
                      >
                        <CalendarCheck className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                        <span>My bookings</span>
                      </Link>

                      <Link
                        href="/with-driver"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-raised"
                      >
                        <UserCheck className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                        <span>Book a driver</span>
                      </Link>

                      <Link
                        href="/account"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors hover:bg-raised"
                      >
                        <Settings className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                        <span>Account settings</span>
                      </Link>

                      <div className="my-1 border-t border-border" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-raised"
                      >
                        <LogOut className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Mobile & Tablet Right Actions (Bell for Admin, Quick CTA, Hamburger) */}
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            {!user && (
              <Button asChild variant="cta" size="sm" className="h-9 px-3 text-xs">
                <Link href="/login">Sign In</Link>
              </Button>
            )}

            {user?.role === "ADMIN" && (
              <div className="relative" ref={mobileNotificationsRef}>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setNotificationsOpen((v) => !v);
                  }}
                  aria-expanded={notificationsOpen}
                  aria-haspopup="menu"
                  aria-label="Notifications"
                  className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  {adminNotifications.length > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand px-1 font-mono text-[10px] font-bold tabular-nums text-charcoal">
                      {adminNotifications.length}
                    </span>
                  )}
                </button>
                {notificationsOpen && renderNotificationsMenu()}
              </div>
            )}

            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/15"
              onClick={() => {
                setNotificationsOpen(false);
                setMobileOpen((v) => !v);
              }}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" strokeWidth={1.75} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Scrollable Drawer */}
        {mobileOpen && (
          <div className="max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-white/10 bg-charcoal-deep px-4 py-4 pb-24 text-white lg:hidden">
            {user && (
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/10">
                  {user.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.photoUrl}
                      alt={user.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-4 w-4 text-brand" strokeWidth={1.75} aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-slate-400">{user.email}</p>
                </div>
              </div>
            )}

            <nav className="flex flex-col gap-1">
              {isAdminArea ? (
                <>
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-brand">
                    Admin Panel
                  </p>
                  {ADMIN_NAV.map((item) => {
                    const active =
                      item.href === "/admin"
                        ? pathname === "/admin"
                        : item.href === "/admin/users"
                          ? pathname.startsWith("/admin/users") ||
                            pathname.startsWith("/admin/drivers")
                          : pathname.startsWith(item.href);
                    const showBadge =
                      item.href === "/admin/pricing" && pendingPricingCount > 0;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? "bg-brand font-semibold text-charcoal"
                            : "text-slate-200 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span>{item.label}</span>
                        {showBadge && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                              active
                                ? "bg-charcoal/15 text-charcoal"
                                : "bg-brand text-charcoal"
                            }`}
                          >
                            {pendingPricingCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </>
              ) : isDriverArea ? (
                <>
                  <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-brand">
                    Driver Portal
                  </p>
                  {DRIVER_NAV.map((item) => {
                    const active =
                      item.href === "/driver"
                        ? pathname === "/driver" ||
                          pathname.startsWith("/driver/vehicle") ||
                          pathname.startsWith("/driver/profile") ||
                          pathname.startsWith("/driver/availability")
                        : pathname.startsWith(item.href);
                    const badgeCount =
                      item.href === "/driver/trips"
                        ? driverBadges.trips
                        : item.href === "/driver/pricing"
                          ? driverBadges.pricing
                          : 0;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? "bg-brand font-semibold text-charcoal"
                            : "text-slate-200 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span>{item.label}</span>
                        {badgeCount > 0 && (
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                              active
                                ? "bg-charcoal/15 text-charcoal"
                                : "bg-brand text-charcoal"
                            }`}
                          >
                            {badgeCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </>
              ) : (
                <>
                  <Link
                    href="/"
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      pathname === "/"
                        ? "bg-brand font-semibold text-charcoal"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    Home
                  </Link>
                  <Link
                    href="/vehicles"
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      pathname.startsWith("/vehicles")
                        ? "bg-brand font-semibold text-charcoal"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    Vehicles
                  </Link>
                  <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-brand">
                    Services
                  </div>
                  {services.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`rounded-lg px-5 py-2 text-sm transition-colors ${
                        pathname.startsWith(item.href)
                          ? "bg-white/10 font-semibold text-brand"
                          : "text-slate-300 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {item.title}
                    </Link>
                  ))}
                  <Link
                    href="/how-it-works"
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      pathname.startsWith("/how-it-works")
                        ? "bg-brand font-semibold text-charcoal"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    How it works
                  </Link>
                  <Link
                    href="/become-a-driver"
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      pathname.startsWith("/become-a-driver")
                        ? "bg-brand font-semibold text-charcoal"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    List your vehicle
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      pathname.startsWith("/contact")
                        ? "bg-brand font-semibold text-charcoal"
                        : "text-slate-200 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    Contact us
                  </Link>
                </>
              )}

              <div className="my-2 border-t border-white/10" />
              {!user ? (
                <div className="flex gap-2">
                  <Button
                    asChild
                    variant="outline"
                    className="flex-1 border-white/20 bg-transparent text-white hover:bg-white/10"
                  >
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      Sign In
                    </Link>
                  </Button>
                  <Button asChild variant="cta" className="flex-1">
                    <Link href="/register" onClick={() => setMobileOpen(false)}>
                      Register
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <Link
                    href="/account/bookings"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    My bookings
                  </Link>
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10"
                  >
                    Account settings
                  </Link>
                  {user.role === "DRIVER" && !isDriverArea && (
                    <Button asChild variant="cta" className="mt-1">
                      <Link href="/driver" onClick={() => setMobileOpen(false)}>
                        Driver portal
                      </Link>
                    </Button>
                  )}
                  {user.role === "ADMIN" && !isAdminArea && (
                    <Button asChild variant="cta" className="mt-1">
                      <Link href="/admin" onClick={() => setMobileOpen(false)}>
                        Admin dashboard
                      </Link>
                    </Button>
                  )}
                  {isPortalArea && (
                    <Link
                      href="/"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
                    >
                      View public site
                    </Link>
                  )}
                  <Button
                    variant="outline"
                    onClick={handleLogout}
                    className="mt-1 border-white/20 bg-transparent text-white hover:bg-white/10"
                  >
                    Sign out
                  </Button>
                </div>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Mobile bottom tab bar for logged-in users */}
      {user && (
        <nav
          aria-label="Mobile account navigation"
          className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-border bg-card/95 px-2 backdrop-blur-md shadow-[0_-2px_12px_rgba(15,23,42,0.08)] lg:hidden no-print"
        >
          <Link
            href="/vehicles"
            className={`flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-semibold ${
              pathname.startsWith("/vehicles") ? "text-primary" : "text-ink-secondary"
            }`}
          >
            <Compass className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Browse</span>
          </Link>
          <Link
            href="/account/bookings"
            className={`flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-semibold ${
              pathname.startsWith("/account/bookings")
                ? "text-primary"
                : "text-ink-secondary"
            }`}
          >
            <CalendarCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Bookings</span>
          </Link>
          {(user.role === "DRIVER" || user.role === "ADMIN") && (
            <Link
              href={user.role === "ADMIN" ? "/admin" : "/driver"}
              className={`flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-semibold ${
                pathname.startsWith("/driver") || pathname.startsWith("/admin")
                  ? "text-primary"
                  : "text-ink-secondary"
              }`}
            >
              {user.role === "ADMIN" ? (
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Car className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{user.role === "ADMIN" ? "Admin" : "Driver"}</span>
            </Link>
          )}
          <Link
            href="/account"
            className={`flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-semibold ${
              pathname === "/account" ? "text-primary" : "text-ink-secondary"
            }`}
          >
            <User className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Account</span>
          </Link>
        </nav>
      )}
    </>
  );
}
