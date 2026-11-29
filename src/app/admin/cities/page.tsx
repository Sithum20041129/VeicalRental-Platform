import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { AdminCitiesClient } from "@/components/admin/admin-cities-client";

export const dynamic = "force-dynamic";

export default async function AdminCitiesPage() {
  await requirePageRole(["ADMIN"], "/admin/cities");
  const cities = await prisma.city.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          Cities Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage the city list used in driver profiles and trip checks.
        </p>
      </div>
      <AdminCitiesClient cities={cities} />
    </div>
  );
}
