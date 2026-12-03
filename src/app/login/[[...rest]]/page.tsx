import { Suspense } from "react";
import { LoginView } from "@/components/auth/login-view";
import { isClerkEnabled } from "@/server/auth/roles";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-20 text-center text-sm text-ink-muted">
          Loading sign in...
        </div>
      }
    >
      <LoginView clerkEnabled={isClerkEnabled()} />
    </Suspense>
  );
}
