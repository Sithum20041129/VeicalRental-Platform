"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SignUp } from "@clerk/nextjs";

export function RegisterView({ clerkEnabled }: { clerkEnabled: boolean }) {
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");
  const safeNext =
    nextUrl && nextUrl.startsWith("/") && !nextUrl.startsWith("//")
      ? nextUrl
      : null;

  const redirectUrl = safeNext
    ? `/auth/redirect?next=${encodeURIComponent(safeNext)}`
    : "/auth/redirect";

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-5xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-2xl border border-border bg-card shadow-[0_10px_30px_rgba(15,23,42,0.08)] lg:grid-cols-12">
        <div className="relative hidden min-h-[260px] bg-charcoal lg:col-span-5 lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/redesign/hero-road.jpg"
            alt="RideFlow Sri Lanka"
            className="h-full w-full object-cover object-right opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/50 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              Join RideFlow
            </p>
            <h1 className="mt-1 text-2xl font-bold leading-tight">
              Book verified vehicles across Sri Lanka
            </h1>
            <p className="mt-2 text-xs text-slate-300">
              Instant booking confirmation, transparent rates, and secure
              authentication powered by Clerk.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center p-5 sm:p-8 lg:col-span-7">
          {clerkEnabled ? (
            <div className="w-full flex justify-center">
              <SignUp
                routing="path"
                path="/register"
                signInUrl="/login"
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
            <div className="w-full max-w-md space-y-3 rounded-xl border border-warning-border bg-warning-bg p-5 text-sm text-ink">
              <p className="font-bold">Clerk keys not configured yet</p>
              <p className="text-xs text-ink-secondary">
                Add{" "}
                <code className="font-mono">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code>{" "}
                and <code className="font-mono">CLERK_SECRET_KEY</code> to enable
                Clerk sign-up. You can sign in with a test account on the{" "}
                <Link href="/login" className="font-semibold text-primary underline">
                  login page
                </Link>
                .
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
