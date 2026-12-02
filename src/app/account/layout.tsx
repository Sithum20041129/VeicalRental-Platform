import { requirePageAuth } from "@/server/auth/requireRole";
import { CustomerSubnav } from "@/components/account/customer-subnav";

export const dynamic = "force-dynamic";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageAuth("/account");

  return (
    <div className="bg-surface">
      <section className="border-b border-white/10 bg-charcoal text-white no-print">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                Customer Portal
              </p>
              <h1 className="mt-1 truncate text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Welcome back, {user.name.split(" ")[0]}
              </h1>
              <p className="mt-0.5 truncate text-xs text-slate-300 sm:text-sm">
                Manage your reservations, driving licence, and trip details
              </p>
            </div>
            <CustomerSubnav />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
