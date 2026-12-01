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
  Search,
  ChevronDown,
  Settings,
  UserCheck,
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
}

const DRIVER_NAV = [
  { href: "/driver", label: "Dashboard" },
  { href: "/driver/trips", label: "My Trips" },
  { href: "/driver/pricing", label: "Pricing" },
] as const;

const ADMIN_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users & Promote" },
  { href: "/admin/drivers", label: "Drivers" },
  { href: "/admin/bookings", label: "Bookings" },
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
  driverBadges = { trips: 0, pricing: 0 },
}: {
  user: NavbarUser | null;
  services?: SiteService[];
  pendingPricingCount?: number;
  driverBadges?: { trips: number; pricing: number };
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [servicesOpen, setServicesOpen] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const servicesRef = React.useRef<HTMLDivElement>(null);
  const accountRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        servicesRef.current &&
        !servicesRef.current.contains(event.target as Node)
      ) {
        setServicesOpen(false);
      }
      if (
        accountRef.current &&
        !accountRef.current.contains(event.target as Node)
      ) {
        setAccountOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setServicesOpen(false);
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    setServicesOpen(false);
    if (trimmed) {
      router.push(`/vehicles?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/vehicles");
    }
  }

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

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="flex h-16 w-full items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-lg font-medium tracking-tight text-ink"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Car className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span>RideFlow</span>
          </Link>

          <nav
            aria-label="Main navigation"
            className={`hidden min-w-0 flex-1 items-center gap-2 overflow-x-auto md:flex ${
              isAdminArea ? "justify-between" : "justify-evenly"
            }`}
          >
              {isAdminArea ? (
                ADMIN_NAV.map((item) => {
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname.startsWith(item.href);
                  const showBadge =
                    item.href === "/admin/pricing" && pendingPricingCount > 0;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm transition-colors duration-150 ease-smooth ${
                        active
                          ? "bg-primary font-medium text-primary-foreground"
                          : "font-normal text-ink-secondary hover:bg-raised hover:text-ink"
                      }`}
                    >
                      <span>{item.label}</span>
                      {showBadge && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums ${
                            active
                              ? "bg-white/20 text-primary-foreground"
                              : "border border-warning-border bg-warning-bg text-warning"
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
                      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm transition-colors duration-150 ease-smooth ${
                        active
                          ? "bg-primary font-medium text-primary-foreground"
                          : "font-normal text-ink-secondary hover:bg-raised hover:text-ink"
                      }`}
                    >
                      <span>{item.label}</span>
                      {badgeCount > 0 && (
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums ${
                            active
                              ? "bg-white/20 text-primary-foreground"
                              : "border border-warning-border bg-warning-bg text-warning"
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
                    href="/vehicles"
                    className={`whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${pathname.startsWith("/vehicles")
                      ? "font-medium text-ink"
                      : "font-normal text-ink-secondary hover:text-ink"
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
                      className={`inline-flex items-center gap-1 whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${isServicesActive
                        ? "font-medium text-ink"
                        : "font-normal text-ink-secondary hover:text-ink"
                        }`}
                    >
                      <span>Services</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-ink-muted transition-transform duration-150 ease-smooth ${servicesOpen ? "rotate-180" : ""
                          }`}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </button>

                    {servicesOpen && (
                      <div
                        role="menu"
                        className="absolute left-0 top-full mt-2 w-56 rounded-xl border border-border bg-card p-1.5 shadow-[0_8px_24px_rgba(31,27,22,0.08)]"
                      >
                        {services.map((item) => (
                          <Link
                            key={item.id}
                            href={item.href}
                            role="menuitem"
                            onClick={() => setServicesOpen(false)}
                            className="block rounded-lg px-3 py-2 transition-colors duration-150 ease-smooth hover:bg-raised"
                          >
                            <div className="text-sm font-medium text-ink">
                              {item.title}
                            </div>
                            <div className="text-xs text-ink-muted">
                              {item.description}
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    href="/how-it-works"
                    className={`whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${pathname.startsWith("/how-it-works")
                      ? "font-medium text-ink"
                      : "font-normal text-ink-secondary hover:text-ink"
                      }`}
                  >
                    How it works
                  </Link>

                  <Link
                    href="/contact"
                    className={`whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${pathname.startsWith("/contact")
                      ? "font-medium text-ink"
                      : "font-normal text-ink-secondary hover:text-ink"
                      }`}
                  >
                    Contact us
                  </Link>

                  <Link
                    href="/faq"
                    className={`whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${pathname.startsWith("/faq")
                      ? "font-medium text-ink"
                      : "font-normal text-ink-secondary hover:text-ink"
                      }`}
                  >
                    FAQ
                  </Link>
                </>
              )}
            </nav>

          <div className="hidden shrink-0 items-center gap-3 md:flex">
            {!isPortalArea && (
              <form onSubmit={handleSearch} className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  aria-label="Search vehicles"
                  className="h-9 w-44 rounded-lg border border-border bg-card pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150 ease-smooth focus:border-primary focus:outline-none lg:w-52"
                />
              </form>
            )}

            {!user ? (
              <>
                <Link
                  href="/login"
                  className="whitespace-nowrap px-2 py-1 text-sm font-normal text-ink-secondary transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  Log in
                </Link>
                <Button asChild variant="cta" size="sm">
                  <Link href="/register">Sign up</Link>
                </Button>
              </>
            ) : (
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                >
                  <User className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-ink-muted transition-transform duration-150 ease-smooth ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-border bg-card p-1.5 shadow-[0_8px_24px_rgba(31,27,22,0.08)]"
                  >
                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                      >
                        <ShieldCheck className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                        <span>Admin</span>
                      </Link>
                    )}

                    {user.role === "DRIVER" && (
                      <Link
                        href="/driver"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                      >
                        <Car className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                        <span>Driver portal</span>
                      </Link>
                    )}

                    <Link
                      href="/account/bookings"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                    >
                      <CalendarCheck className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                      <span>My bookings</span>
                    </Link>

                    <Link
                      href="/with-driver"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                    >
                      <UserCheck className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                      <span>Book a driver</span>
                    </Link>

                    <Link
                      href="/account"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                    >
                      <Settings className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                      <span>Account settings</span>
                    </Link>

                    <div className="my-1 border-t border-border" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                    >
                      <LogOut className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-ink transition-colors duration-150 ease-smooth hover:bg-raised md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-border bg-card px-4 py-4 md:hidden">
            {!isPortalArea && (
              <form onSubmit={handleSearch} className="relative mb-3">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search"
                  aria-label="Search vehicles"
                  className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
                />
              </form>
            )}

            <nav className="flex flex-col gap-1">
              {isAdminArea ? (
                ADMIN_NAV.map((item) => {
                  const showBadge =
                    item.href === "/admin/pricing" && pendingPricingCount > 0;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                    >
                      <span>{item.label}</span>
                      {showBadge && (
                        <span className="rounded-md border border-warning-border bg-warning-bg px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-warning">
                          {pendingPricingCount}
                        </span>
                      )}
                    </Link>
                  );
                })
              ) : isDriverArea ? (
                DRIVER_NAV.map((item) => {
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
                      className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                    >
                      <span>{item.label}</span>
                      {badgeCount > 0 && (
                        <span className="rounded-md border border-warning-border bg-warning-bg px-1.5 py-0.5 font-mono text-xs font-medium tabular-nums text-warning">
                          {badgeCount}
                        </span>
                      )}
                    </Link>
                  );
                })
              ) : (
                <>
                  <Link
                    href="/vehicles"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                  >
                    Vehicles
                  </Link>

                  <div className="px-3 pt-2 pb-1 text-xs font-medium text-ink-muted">
                    Services
                  </div>
                  {services.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-5 py-2 text-sm text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                    >
                      {item.title}
                    </Link>
                  ))}

                  <Link
                    href="/how-it-works"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                  >
                    How it works
                  </Link>
                  <Link
                    href="/contact"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                  >
                    Contact us
                  </Link>
                  <Link
                    href="/faq"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                  >
                    FAQ
                  </Link>
                </>
              )}

              <div className="my-2 border-t border-border" />
              {!user ? (
                <div className="flex gap-2">
                  <Button asChild variant="outline" className="flex-1">
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      Log in
                    </Link>
                  </Button>
                  <Button asChild variant="cta" className="flex-1">
                    <Link href="/register" onClick={() => setMobileOpen(false)}>
                      Sign up
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link
                    href="/account/bookings"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-raised"
                  >
                    My bookings
                  </Link>
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink hover:bg-raised"
                  >
                    Account settings
                  </Link>
                  {user.role === "DRIVER" && (
                    <Button asChild variant="cta">
                      <Link href="/driver" onClick={() => setMobileOpen(false)}>
                        Driver portal
                      </Link>
                    </Button>
                  )}
                  {user.role === "ADMIN" && (
                    <Button asChild variant="primary">
                      <Link href="/admin" onClick={() => setMobileOpen(false)}>
                        Admin dashboard
                      </Link>
                    </Button>
                  )}
                  <Button variant="outline" onClick={handleLogout}>
                    Log out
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
          className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-border bg-card px-2 md:hidden no-print"
        >
          <Link
            href="/vehicles"
            className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${pathname.startsWith("/vehicles") ? "text-primary" : "text-ink-secondary"
              }`}
          >
            <Compass className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Browse</span>
          </Link>
          <Link
            href="/account/bookings"
            className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${pathname.startsWith("/account/bookings")
              ? "text-primary"
              : "text-ink-secondary"
              }`}
          >
            <CalendarCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Bookings</span>
          </Link>
          {(user.role === "DRIVER" || user.role === "ADMIN") && (
            <Link
              href={user.role === "ADMIN" ? "/admin" : "/driver"}
              className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${pathname.startsWith("/driver") || pathname.startsWith("/admin")
                ? "text-primary"
                : "text-ink-secondary"
                }`}
            >
              {user.role === "ADMIN" ? (
                <ShieldCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Car className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{user.role === "ADMIN" ? "Admin" : "Portal"}</span>
            </Link>
          )}
          <Link
            href="/account"
            className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${pathname === "/account" ? "text-primary" : "text-ink-secondary"
              }`}
          >
            <User className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Account</span>
          </Link>
        </nav>
      )}
    </>
  );
}
