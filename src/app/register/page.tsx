"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { registerAction } from "@/server/actions/auth";

function passwordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: "Weak", score, color: "bg-red-500" };
  if (score === 2) return { label: "Fair", score, color: "bg-amber-500" };
  if (score === 3) return { label: "Good", score, color: "bg-blue-600" };
  return { label: "Strong", score, color: "bg-cta" };
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [devVerifyUrl, setDevVerifyUrl] = React.useState<string | null>(null);

  const strength = passwordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFields({});

    const res = await registerAction({ name, email, phone, password });
    setLoading(false);

    if (!res.ok) {
      setError(res.message);
      setFields(res.fields ?? {});
      return;
    }

    if (res.data.devVerificationUrl) {
      setDevVerifyUrl(res.data.devVerificationUrl);
      return;
    }

    router.push(nextUrl && nextUrl.startsWith("/") ? nextUrl : "/account");
    router.refresh();
  }

  if (devVerifyUrl) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-heading text-xl text-emerald-800">
            <CheckCircle2 className="h-6 w-6 text-cta" />
            Account created!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-700">
            Please verify your email address before confirming a booking. Since
            SMTP is in local dev mode, click the verification link below:
          </p>
          <Button asChild variant="cta" className="w-full">
            <Link
              href={
                nextUrl
                  ? `${new URL(devVerifyUrl).pathname}${new URL(devVerifyUrl).search}&next=${encodeURIComponent(nextUrl)}`
                  : `${new URL(devVerifyUrl).pathname}${new URL(devVerifyUrl).search}`
              }
            >
              Verify my email now
            </Link>
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              router.push(nextUrl && nextUrl.startsWith("/") ? nextUrl : "/account");
              router.refresh();
            }}
          >
            Continue browsing
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="font-heading text-2xl">Create your account</CardTitle>
        <p className="mt-1 text-sm text-slate-600">
          Book vehicles with verified drivers or self-drive in minutes.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-danger">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="reg-name"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Full name
            </label>
            <Input
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nimali Fernando"
              required
            />
            {fields.name && (
              <p className="mt-1 text-xs text-danger">{fields.name}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Email address
            </label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
            {fields.email && (
              <p className="mt-1 text-xs text-danger">{fields.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-phone"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Phone number
            </label>
            <Input
              id="reg-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+94 77 123 4567"
              required
            />
            {fields.phone && (
              <p className="mt-1 text-xs text-danger">{fields.phone}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="mb-1 block text-sm font-semibold text-ink"
            >
              Password (minimum 8 characters)
            </label>
            <PasswordInput
              id="reg-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {password.length > 0 && (
              <div className="mt-2">
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((idx) => (
                    <div
                      key={idx}
                      className={`h-1.5 flex-1 rounded-full ${
                        idx <= strength.score ? strength.color : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Password strength: <strong>{strength.label}</strong>
                </p>
              </div>
            )}
            {fields.password && (
              <p className="mt-1 text-xs text-danger">{fields.password}</p>
            )}
          </div>

          <Button type="submit" variant="cta" size="lg" className="w-full" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Already have an account?{" "}
          <Link
            href={nextUrl ? `/login?next=${encodeURIComponent(nextUrl)}` : "/login"}
            className="font-semibold text-primary hover:underline"
          >
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-[75vh] items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
