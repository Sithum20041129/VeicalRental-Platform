import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { AdminShellNav } from "@/components/admin/admin-shell-nav";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requirePageRole(["ADMIN"], "/admin");

  const [pendingPricingCount, activeTripsCount] = await Promise.all([
    prisma.pricingRequest.count({ where: { status: "PENDING" } }),
    prisma.booking.count({
      where: { status: { in: ["CONFIRMED", "IN_PROGRESS"] } },
    }),
  ]);

  return (
    <div className="min-h-[calc(100vh-72px)] bg-surface">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-6">
          <AdminShellNav
            pendingPricingCount={pendingPricingCount}
            activeTripsCount={activeTripsCount}
          />
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
