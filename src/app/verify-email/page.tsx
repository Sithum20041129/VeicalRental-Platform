import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { verifyEmailAction } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; next?: string }>;
}) {
  const { token, next } = await searchParams;
  const result = token ? await verifyEmailAction(token) : null;

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
            {result?.ok ? (
              <CheckCircle2 className="h-7 w-7 text-cta" />
            ) : (
              <XCircle className="h-7 w-7 text-danger" />
            )}
          </div>
          <CardTitle className="font-heading text-2xl">
            {result?.ok ? "Email verified!" : "Verification unsuccessful"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">
            {result?.ok
              ? "Your email is verified. You can now confirm bookings instantly."
              : result?.message ?? "Missing verification token."}
          </p>
          <Button asChild variant="primary" className="w-full">
            <Link href={next && next.startsWith("/") ? next : "/vehicles"}>
              {next ? "Return to your booking" : "Browse vehicles"}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
