"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { SignIn } from "@clerk/nextjs";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { demoLoginAction } from "@/server/actions/auth";
import { DEMO_TEST_ACCOUNTS } from "@/server/auth/roles";

export function LoginView({ clerkEnabled }: { clerkEnabled: boolean }) {
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");
  const safeNext =
    nextUrl && nextUrl.startsWith("/") && !nextUrl.startsWith("//")
      ? nextUrl
      : null;

  const redirectUrl = safeNext
    ? `/auth/redirect?next=${encodeURIComponent(safeNext)}`
    : "/auth/redirect";

  const [loadingRole, setLoadingRole] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleDemoLogin(email: string, label: string) {
    setLoadingRole(label);
    setError(null);
    const res = await demoLoginAction(email);
    if (!res.ok) {
      setLoadingRole(null);
      setError(res.message);
      return;
    }
    window.location.assign(redirectUrl);
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-5xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_10px_30px_rgba(15,23,42,0.08)] lg:grid-cols-12">
        {/* Left Visual Column */}
        <div className="relative hidden min-h-[260px] bg-charcoal lg:col-span-5 lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/redesign/promo-dark.jpg"
            alt="RideFlow vehicle"
            className="h-full w-full object-cover object-right opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/50 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              RideFlow Portal
            </p>
            <h1 className="mt-1 text-2xl font-bold leading-tight">
              One sign-in for Customers, Drivers &amp; Admins
            </h1>
            <p className="mt-2 text-xs text-slate-300">
              Your role is read directly from your Clerk access token to load
              the right dashboard automatically.
            </p>
          </div>
        </div>

        {/* Right Clerk SignIn + Demo Test Accounts */}
        <div className="flex flex-col items-center justify-center p-5 sm:p-8 lg:col-span-7">
          {clerkEnabled ? (
            <div className="w-full flex justify-center">
              <SignIn
                routing="path"
                path="/login"
                signUpUrl="/register"
                fallbackRedirectUrl={redirectUrl}
                appearance={{
                  elements: {
                    rootBox: "w-full max-w-md",
                    card: "w-full shadow-none border-0 bg-transparent p-0",
                    headerTitle: "text-2xl font-bold text-[#111827]",
                    headerSubtitle: "text-sm text-[#4B5563]",
                    formButtonPrimary:
                      "bg-[#F5B700] hover:bg-[#E0A600] text-[#141923] font-semibold shadow-none",
                    footerActionLink: "text-[#B45309] hover:text-[#92400E]",
                  },
                }}
              />
            </div>
          ) : (
            <div className="w-full max-w-md rounded-xl border border-warning-border bg-warning-bg p-4 text-sm text-ink">
              <p className="font-bold">Clerk keys not configured yet</p>
              <p className="mt-1 text-xs text-ink-secondary">
                Add{" "}
                <code className="font-mono">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code>{" "}
                and <code className="font-mono">CLERK_SECRET_KEY</code> to your{" "}
                <code className="font-mono">.env</code> / Cloudflare secrets to
                enable Clerk Sign In. You can still use the test accounts below.
              </p>
            </div>
          )}

          {/* One-Click Seeded Test Accounts */}
          <div className="mt-6 w-full max-w-md border-t border-border pt-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink-secondary">
              <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span>Test accounts (one-click sign in)</span>
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              Quickly test the Customer, Driver, or Admin dashboard using seeded
              accounts.
            </p>

            {error && (
              <div className="mt-3 rounded-xl border border-red-200 bg-danger-bg px-3 py-2 text-xs font-medium text-danger">
                {error}
              </div>
            )}

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {DEMO_TEST_ACCOUNTS.map((account) => (
                <Button
                  key={account.role}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={loadingRole !== null}
                  onClick={() => handleDemoLogin(account.email, account.label)}
                  title={account.email}
                >
                  {loadingRole === account.label
                    ? "Signing in..."
                    : account.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
