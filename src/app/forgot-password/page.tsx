"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requestPasswordResetAction } from "@/server/actions/auth";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [devResetUrl, setDevResetUrl] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await requestPasswordResetAction({ email });
    setLoading(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setSent(true);
    if (res.data.devResetUrl) {
      setDevResetUrl(res.data.devResetUrl);
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="font-heading text-2xl">Forgot password</CardTitle>
          <p className="mt-1 text-sm text-slate-600">
            Enter your email and we&apos;ll send a single-use reset link valid for 1 hour.
          </p>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
                If an account exists for <strong>{email}</strong>, a reset link has
                been prepared.
              </p>
              {devResetUrl && (
                <Button asChild variant="primary" className="w-full">
                  <Link href={`${new URL(devResetUrl).pathname}${new URL(devResetUrl).search}`}>
                    Open dev reset link
                  </Link>
                </Button>
              )}
              <Button asChild variant="outline" className="w-full">
                <Link href="/login">Back to login</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-danger">
                  {error}
                </p>
              )}
              <div>
                <label
                  htmlFor="forgot-email"
                  className="mb-1 block text-sm font-semibold text-ink"
                >
                  Email address
                </label>
                <Input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" variant="primary" className="w-full" disabled={loading}>
                {loading ? "Sending..." : "Send reset link"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
