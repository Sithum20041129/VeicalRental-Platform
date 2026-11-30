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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { logoutAction } from "@/server/actions/auth";
import type { Role } from "@prisma/client";

export interface NavbarUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

const SERVICE_LINKS = [
  { href: "/with-driver", label: "With a driver", desc: "Chauffeur-driven trips" },
  { href: "/self-drive", label: "Self-drive", desc: "Drive on your own schedule" },
  { href: "/become-a-driver", label: "Become a driver", desc: "List your vehicle" },
];

export function Navbar({ user }: { user: NavbarUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [servicesOpen, setServicesOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const servicesRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        servicesRef.current &&
        !servicesRef.current.contains(event.target as Node)
      ) {
        setServicesOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setServicesOpen(false);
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
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  const isServicesActive =
    pathname.startsWith("/with-driver") ||
    pathname.startsWith("/self-drive") ||
    pathname.startsWith("/become-a-driver");

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6 lg:gap-8">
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
              className="hidden items-center gap-5 lg:gap-6 md:flex"
            >
              <Link
                href="/vehicles"
                className={`whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${
                  pathname.startsWith("/vehicles")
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
                  className={`inline-flex items-center gap-1 whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${
                    isServicesActive
                      ? "font-medium text-ink"
                      : "font-normal text-ink-secondary hover:text-ink"
                  }`}
                >
                  <span>Services</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-ink-muted transition-transform duration-150 ease-smooth ${
                      servicesOpen ? "rotate-180" : ""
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
                    {SERVICE_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setServicesOpen(false)}
                        className="block rounded-lg px-3 py-2 transition-colors duration-150 ease-smooth hover:bg-raised"
                      >
                        <div className="text-sm font-medium text-ink">
                          {item.label}
                        </div>
                        <div className="text-xs text-ink-muted">{item.desc}</div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <Link
                href="/how-it-works"
                className={`whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${
                  pathname.startsWith("/how-it-works")
                    ? "font-medium text-ink"
                    : "font-normal text-ink-secondary hover:text-ink"
                }`}
              >
                How it works
              </Link>

              <Link
                href="/contact"
                className={`whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${
                  pathname.startsWith("/contact")
                    ? "font-medium text-ink"
                    : "font-normal text-ink-secondary hover:text-ink"
                }`}
              >
                Contact us
              </Link>

              <Link
                href="/faq"
                className={`whitespace-nowrap text-sm transition-colors duration-150 ease-smooth ${
                  pathname.startsWith("/faq")
                    ? "font-medium text-ink"
                    : "font-normal text-ink-secondary hover:text-ink"
                }`}
              >
                FAQ
              </Link>
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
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
              <>
                <Link
                  href="/account/bookings"
                  className="whitespace-nowrap px-2 py-1 text-sm font-normal text-ink-secondary transition-colors duration-150 ease-smooth hover:text-ink"
                >
                  My bookings
                </Link>

                {user.role === "DRIVER" && (
                  <Button asChild variant="cta" size="sm">
                    <Link href="/driver">Driver portal</Link>
                  </Button>
                )}

                {user.role === "ADMIN" && (
                  <Button asChild variant="primary" size="sm">
                    <Link href="/admin">
                      <ShieldCheck className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      Admin
                    </Link>
                  </Button>
                )}

                <Link
                  href="/account"
                  className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                >
                  <User className="h-4 w-4 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                  <span className="max-w-[100px] truncate">{user.name}</span>
                </Link>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  aria-label="Log out"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </>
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

            <nav className="flex flex-col gap-1">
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
              {SERVICE_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-5 py-2 text-sm text-ink transition-colors duration-150 ease-smooth hover:bg-raised"
                >
                  {item.label}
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
            className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${
              pathname.startsWith("/vehicles") ? "text-primary" : "text-ink-secondary"
            }`}
          >
            <Compass className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Browse</span>
          </Link>
          <Link
            href="/account/bookings"
            className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${
              pathname.startsWith("/account/bookings")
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
              className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${
                pathname.startsWith("/driver") || pathname.startsWith("/admin")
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
            className={`flex flex-col items-center gap-1 px-3 py-1 text-xs font-medium ${
              pathname === "/account" ? "text-primary" : "text-ink-secondary"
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
