import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { AdminCitiesClient } from "@/components/admin/admin-cities-client";

export const dynamic = "force-dynamic";

export default async function AdminCitiesPage() {
  await requirePageRole(["ADMIN"], "/admin/cities");
  const cities = await prisma.city.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-6">
      <AdminCitiesClient cities={cities} />
    </div>
  );
}
