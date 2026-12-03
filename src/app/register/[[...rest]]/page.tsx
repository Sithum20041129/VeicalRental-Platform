import { Suspense } from "react";
import { RegisterView } from "@/components/auth/register-view";
import { isClerkEnabled } from "@/server/auth/roles";

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-20 text-center text-sm text-ink-muted">
          Loading sign up...
        </div>
      }
    >
      <RegisterView clerkEnabled={isClerkEnabled()} />
    </Suspense>
  );
}
