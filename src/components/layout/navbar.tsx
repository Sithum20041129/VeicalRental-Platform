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

export function Navbar({ user }: { user: NavbarUser | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  async function handleLogout() {
    await logoutAction();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="flex items-center gap-2 font-heading text-xl font-extrabold text-primary"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                <Car className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>RideFlow</span>
            </Link>

            <nav
              aria-label="Main navigation"
              className="hidden items-center gap-6 md:flex"
            >
              <Link
                href="/vehicles"
                className={`text-sm font-medium transition-colors hover:text-primary ${
                  pathname.startsWith("/vehicles")
                    ? "text-primary font-semibold"
                    : "text-slate-700"
                }`}
              >
                Vehicles
              </Link>
              <Link
                href="/with-driver"
                className="text-sm font-medium text-slate-700 hover:text-primary"
              >
                With Driver
              </Link>
              <Link
                href="/self-drive"
                className="text-sm font-medium text-slate-700 hover:text-primary"
              >
                Self-Drive
              </Link>
              <Link
                href="/how-it-works"
                className="text-sm font-medium text-slate-700 hover:text-primary"
              >
                How it works
              </Link>
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {!user ? (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild variant="primary" size="sm">
                  <Link href="/register">Sign up</Link>
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/account/bookings"
                  className="text-sm font-medium text-slate-700 hover:text-primary px-2 py-1"
                >
                  My Bookings
                </Link>

                {user.role === "DRIVER" && (
                  <Button asChild variant="cta" size="sm">
                    <Link href="/driver">Driver Portal</Link>
                  </Button>
                )}

                {user.role === "ADMIN" && (
                  <Button asChild variant="primary" size="sm">
                    <Link href="/admin">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Admin
                    </Link>
                  </Button>
                )}

                <Link
                  href="/account"
                  className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-slate-100"
                >
                  <User className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </Link>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleLogout}
                  aria-label="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>

          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-ink md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-border bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-2">
              <Link
                href="/vehicles"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-ink hover:bg-slate-50"
              >
                Vehicles
              </Link>
              <Link
                href="/with-driver"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-ink hover:bg-slate-50"
              >
                With Driver
              </Link>
              <Link
                href="/self-drive"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-ink hover:bg-slate-50"
              >
                Self-Drive
              </Link>
              <Link
                href="/how-it-works"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-ink hover:bg-slate-50"
              >
                How it works
              </Link>
              <Link
                href="/faq"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-ink hover:bg-slate-50"
              >
                FAQ
              </Link>
              <div className="my-2 border-t border-border" />
              {!user ? (
                <div className="flex gap-2">
                  <Button asChild variant="outline" className="flex-1">
                    <Link href="/login" onClick={() => setMobileOpen(false)}>
                      Login
                    </Link>
                  </Button>
                  <Button asChild variant="primary" className="flex-1">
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
                    className="rounded-xl px-3 py-2.5 text-base font-medium text-ink hover:bg-slate-50"
                  >
                    My Bookings
                  </Link>
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-base font-medium text-ink hover:bg-slate-50"
                  >
                    Account Settings
                  </Link>
                  {user.role === "DRIVER" && (
                    <Button asChild variant="cta">
                      <Link href="/driver" onClick={() => setMobileOpen(false)}>
                        Driver Portal
                      </Link>
                    </Button>
                  )}
                  {user.role === "ADMIN" && (
                    <Button asChild variant="primary">
                      <Link href="/admin" onClick={() => setMobileOpen(false)}>
                        Admin Dashboard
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

      {/* Mobile bottom tab bar for logged-in users (§7.2) */}
      {user && (
        <nav
          aria-label="Mobile account navigation"
          className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-border bg-white px-2 md:hidden no-print"
        >
          <Link
            href="/vehicles"
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-xs font-medium ${
              pathname.startsWith("/vehicles") ? "text-primary" : "text-slate-600"
            }`}
          >
            <Compass className="h-5 w-5" aria-hidden="true" />
            <span>Browse</span>
          </Link>
          <Link
            href="/account/bookings"
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-xs font-medium ${
              pathname.startsWith("/account/bookings")
                ? "text-primary"
                : "text-slate-600"
            }`}
          >
            <CalendarCheck className="h-5 w-5" aria-hidden="true" />
            <span>Bookings</span>
          </Link>
          {(user.role === "DRIVER" || user.role === "ADMIN") && (
            <Link
              href={user.role === "ADMIN" ? "/admin" : "/driver"}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-xs font-semibold ${
                pathname.startsWith("/driver") || pathname.startsWith("/admin")
                  ? "text-cta"
                  : "text-slate-700"
              }`}
            >
              {user.role === "ADMIN" ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Car className="h-5 w-5" aria-hidden="true" />
              )}
              <span>{user.role === "ADMIN" ? "Admin" : "Portal"}</span>
            </Link>
          )}
          <Link
            href="/account"
            className={`flex flex-col items-center gap-0.5 px-3 py-1 text-xs font-medium ${
              pathname === "/account" ? "text-primary" : "text-slate-600"
            }`}
          >
            <User className="h-5 w-5" aria-hidden="true" />
            <span>Account</span>
          </Link>
        </nav>
      )}
    </>
  );
}
