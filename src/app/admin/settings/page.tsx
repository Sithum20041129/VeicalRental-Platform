import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { AdminSettingsClient } from "@/components/admin/admin-settings-client";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requirePageRole(["ADMIN"], "/admin/settings");
  const settings = await getSettings(prisma);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          Platform Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure turnaround buffers, lead times, cancellation windows, and
          currency.
        </p>
      </div>
      <AdminSettingsClient initial={settings} />
    </div>
  );
}
