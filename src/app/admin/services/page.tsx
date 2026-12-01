import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getServiceVehiclePolicy } from "@/server/services/site-services";
import { AdminServicesClient } from "@/components/admin/admin-services-client";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  await requirePageRole(["ADMIN"], "/admin/services");
  const policy = await getServiceVehiclePolicy(prisma);

  return <AdminServicesClient policy={policy} />;
}
