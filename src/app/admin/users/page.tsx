import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { UserLookupClient } from "@/components/admin/user-lookup-client";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await requirePageRole(["ADMIN"], "/admin/users");
  const recentUsers = await prisma.user.findMany({
    take: 20,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      _count: { select: { bookings: true } },
      driverProfile: {
        select: { id: true, isRemoved: true, isProfileComplete: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      <UserLookupClient initialUsers={recentUsers} />
    </div>
  );
}
