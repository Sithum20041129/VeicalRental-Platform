"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/server/actions/auth";

function ClerkAwareSignOut({
  variant,
  onDone,
}: {
  variant: "menu" | "mobile";
  onDone?: () => void;
}) {
  const router = useRouter();
  const { signOut } = useClerk();
  const [busy, setBusy] = React.useState(false);

  async function handleClick() {
    setBusy(true);
    await logoutAction();
    onDone?.();
    try {
      await signOut({ redirectUrl: "/" });
    } catch {
      router.push("/");
      router.refresh();
    }
  }

  if (variant === "mobile") {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={handleClick}
        className="mt-1 inline-flex h-11 w-full items-center justify-center rounded-lg border border-white/20 bg-transparent px-5 text-sm font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-50"
      >
        {busy ? "Signing out..." : "Sign out"}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      disabled={busy}
      onClick={handleClick}
      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-raised disabled:opacity-50"
    >
      <LogOut className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
      <span>{busy ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}

function DemoOnlySignOut({
  variant,
  onDone,
}: {
  variant: "menu" | "mobile";
  onDone?: () => void;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function handleClick() {
    setBusy(true);
    await logoutAction();
    onDone?.();
    router.push("/");
    router.refresh();
  }

  if (variant === "mobile") {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={handleClick}
        className="mt-1 inline-flex h-11 w-full items-center justify-center rounded-lg border border-white/20 bg-transparent px-5 text-sm font-medium text-white transition-colors hover:bg-white/10 disabled:opacity-50"
      >
        {busy ? "Signing out..." : "Sign out"}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="menuitem"
      disabled={busy}
      onClick={handleClick}
      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-raised disabled:opacity-50"
    >
      <LogOut className="h-4 w-4 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
      <span>{busy ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}

export function SignOutButton({
  clerkEnabled,
  variant = "menu",
  onDone,
}: {
  clerkEnabled: boolean;
  variant?: "menu" | "mobile";
  onDone?: () => void;
}) {
  if (clerkEnabled) {
    return <ClerkAwareSignOut variant={variant} onDone={onDone} />;
  }
  return <DemoOnlySignOut variant={variant} onDone={onDone} />;
}
