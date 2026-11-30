import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSiteServices } from "@/server/services/site-services";
import { AdminServicesClient } from "@/components/admin/admin-services-client";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  await requirePageRole(["ADMIN"], "/admin/services");
  const services = await getSiteServices(prisma);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-medium tracking-[-0.015em] text-ink">
          Services management
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Add, hide, or remove services shown in the navigation bar and home hero.
        </p>
      </div>
      <AdminServicesClient services={services} />
    </div>
  );
}
