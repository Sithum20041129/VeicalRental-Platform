import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import {
  getServiceVehiclePolicy,
  getSiteServices,
} from "@/server/services/site-services";
import { AdminServicesClient } from "@/components/admin/admin-services-client";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  await requirePageRole(["ADMIN"], "/admin/services");
  const [services, policy] = await Promise.all([
    getSiteServices(prisma),
    getServiceVehiclePolicy(prisma),
  ]);

  return (
    <div className="space-y-6">
      <AdminServicesClient services={services} policy={policy} />
    </div>
  );
}
