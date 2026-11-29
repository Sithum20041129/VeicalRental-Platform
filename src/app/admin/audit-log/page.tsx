import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogPage() {
  await requirePageRole(["ADMIN"], "/admin/audit-log");
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-extrabold text-ink">
          Audit Log
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Immutable log of role promotions, driver removals, pricing changes,
          and admin cancellations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Events ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">No audit events recorded yet.</p>
          ) : (
            logs.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="blue">{entry.action}</Badge>
                    <span className="font-semibold text-ink">
                      {entry.entityType} ({entry.entityId})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Actor: {entry.actorId} · Meta: {JSON.stringify(entry.meta)}
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  {entry.createdAt.toISOString()}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
