"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loginAction } from "@/server/actions/auth";

const DEMO_ACCOUNTS = [
  {
    role: "Customer",
    email: "nimali.customer@gmail.com",
    password: "Password@123",
  },
  {
    role: "Driver",
    email: "kamal.driver@gmail.com",
    password: "Password@123",
  },
  {
    role: "Admin",
    email: "admin@rideflow.com",
    password: "Password@123",
  },
] as const;

function LoginForm() {
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function performLogin(loginEmail: string, loginPassword: string) {
    setLoading(true);
    setError(null);

    const res = await loginAction({ email: loginEmail, password: loginPassword });

    if (!res.ok) {
      setLoading(false);
      setError(res.message);
      return;
    }

    let destination = "/account/bookings";
    if (nextUrl && nextUrl.startsWith("/")) {
      destination = nextUrl;
    } else if (res.data.role === "ADMIN") {
      destination = "/admin";
    } else if (res.data.role === "DRIVER") {
      destination = "/driver";
    }

    window.location.assign(destination);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await performLogin(email, password);
  }

  async function handleDemoLogin(demoEmail: string, demoPassword: string) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    await performLogin(demoEmail, demoPassword);
  }

  return (
    <Card className="w-full max-w-md border-0 bg-transparent shadow-none">
      <CardHeader>
        <CardTitle className="text-2xl font-medium text-ink">Log in</CardTitle>
        <p className="mt-1 text-sm text-ink-secondary">
          Manage your bookings, driver portal, or account.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Email address
            </label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="text-sm font-medium text-ink"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button
            type="submit"
            variant="cta"
            size="lg"
            className="w-full"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Log in"}
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-5">
          <p className="text-xs font-medium text-ink-secondary">
            Demo accounts (one-click sign in)
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.role}
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => handleDemoLogin(account.email, account.password)}
                title={`${account.email} / ${account.password}`}
              >
                {account.role}
              </Button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-ink-secondary">
          Don&apos;t have an account?{" "}
          <Link
            href={nextUrl ? `/register?next=${encodeURIComponent(nextUrl)}` : "/register"}
            className="font-medium text-primary hover:underline"
          >
            Sign up
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="mx-auto flex min-h-[75vh] max-w-5xl items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_8px_24px_rgba(31,27,22,0.06)] lg:grid-cols-12">
        <div className="relative min-h-[220px] bg-[#090d12] lg:col-span-5 lg:min-h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/login-hero.jpg"
            alt="RideFlow vehicle"
            className="h-full w-full object-cover object-left"
          />
        </div>
        <div className="flex items-center justify-center p-2 sm:p-4 lg:col-span-7">
          <Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading...</div>}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
