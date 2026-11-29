import Link from "next/link";
import { startOfDay, startOfMonth, startOfYear, subDays } from "date-fns";
import { Download, Info } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requirePageRole } from "@/server/auth/requireRole";
import { getSettings } from "@/server/services/settings";
import { getAnalytics } from "@/server/services/analytics";
import { formatCurrency } from "@/lib/money";
import { VEHICLE_TYPE_LABELS } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

function resolveRange(rangeKey: string, fromStr?: string, toStr?: string) {
  const now = new Date();
  if (rangeKey === "today") return { from: startOfDay(now), to: now, days: 1 };
  if (rangeKey === "7d") return { from: subDays(now, 7), to: now, days: 7 };
  if (rangeKey === "month") return { from: startOfMonth(now), to: now, days: 30 };
  if (rangeKey === "year") return { from: startOfYear(now), to: now, days: 365 };
  if (rangeKey === "custom" && fromStr && toStr) {
    const f = new Date(fromStr);
    const t = new Date(toStr);
    if (!Number.isNaN(f.getTime()) && !Number.isNaN(t.getTime())) {
      const days = Math.max(1, Math.ceil((t.getTime() - f.getTime()) / 86_400_000));
      return { from: f, to: t, days };
    }
  }
  return { from: subDays(now, 30), to: now, days: 30 };
}

function KpiWithTooltip({
  label,
  value,
  info,
  highlight = false,
}: {
  label: string;
  value: string | number;
  info: string;
  highlight?: boolean;
}) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <span title={info} aria-label={info} className="text-slate-400 cursor-help">
            <Info className="h-3.5 w-3.5" />
          </span>
        </div>
        <p
          className={`mt-1 font-heading text-2xl font-extrabold ${
            highlight ? "text-cta" : "text-ink"
          }`}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  await requirePageRole(["ADMIN"], "/admin/analytics");
  const sp = await searchParams;
  const rangeKey = sp.range ?? "30d";
  const { from, to, days } = resolveRange(rangeKey, sp.from, sp.to);

  const [settings, analytics] = await Promise.all([
    getSettings(prisma),
    getAnalytics(prisma, { from, to }),
  ]);

  const presets = [
    { key: "today", label: "Today" },
    { key: "7d", label: "7d" },
    { key: "30d", label: "30d" },
    { key: "month", label: "This month" },
    { key: "year", label: "This year" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-ink">
            Analytics &amp; Revenue
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Completed trip revenue, booking volume, and driver performance.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <a href={`/api/admin/export?type=analytics&days=${days}`}>
            <Download className="h-4 w-4" />
            Export Driver CSV
          </a>
        </Button>
      </div>

      {/* Date range selector */}
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((p) => (
          <Link
            key={p.key}
            href={`/admin/analytics?range=${p.key}`}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
              rangeKey === p.key
                ? "bg-primary text-white"
                : "border border-border bg-white text-ink hover:bg-slate-50"
            }`}
          >
            {p.label}
          </Link>
        ))}
      </div>

      {/* 6 KPI Cards with Info Tooltips (ANA-02, ANA-06) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <KpiWithTooltip
          label="Orders placed"
          value={analytics.ordersPlaced}
          info="All bookings created in this date range across all statuses."
        />
        <KpiWithTooltip
          label="Completed trips"
          value={analytics.completedTrips}
          info="Trips marked Completed by the driver or admin."
        />
        <KpiWithTooltip
          label="Cancelled"
          value={analytics.cancelledTrips}
          info="Bookings cancelled by customers or administrators."
        />
        <KpiWithTooltip
          label="Active drivers"
          value={analytics.activeDrivers}
          info="Drivers with a complete profile who have not been removed."
        />
        <KpiWithTooltip
          label="Revenue (completed)"
          value={formatCurrency(analytics.realizedRevenue, settings.currency)}
          info="Gross booking total of all Completed trips."
          highlight
        />
        <KpiWithTooltip
          label="Upcoming revenue (confirmed)"
          value={formatCurrency(analytics.upcomingRevenue, settings.currency)}
          info="Booking value of upcoming Confirmed or In-Progress trips."
        />
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">By Service Type</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {analytics.byServiceType.length === 0 ? (
              <p className="text-slate-500">No data in range.</p>
            ) : (
              analytics.byServiceType.map((s) => (
                <div key={s.serviceType} className="flex justify-between">
                  <span>
                    {s.serviceType === "WITH_DRIVER"
                      ? "With Driver"
                      : "Self-Drive"}{" "}
                    ({s.orders})
                  </span>
                  <span className="font-bold">
                    {formatCurrency(s.revenue, settings.currency)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">By Vehicle Type</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {analytics.byVehicleType.length === 0 ? (
              <p className="text-slate-500">No data in range.</p>
            ) : (
              analytics.byVehicleType.map((v) => (
                <div key={v.vehicleType} className="flex justify-between">
                  <span>
                    {VEHICLE_TYPE_LABELS[v.vehicleType]} ({v.orders})
                  </span>
                  <span className="font-bold">
                    {formatCurrency(v.revenue, settings.currency)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Routes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {analytics.topRoutes.length === 0 ? (
              <p className="text-slate-500">No routes in range.</p>
            ) : (
              analytics.topRoutes.map((r) => (
                <div key={r.route} className="flex justify-between">
                  <span>{r.route}</span>
                  <span className="font-bold">{r.orders} trip(s)</span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Driver Performance Table (ANA-03) */}
      <Card>
        <CardHeader>
          <CardTitle>Driver Performance</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase text-slate-500">
                <th className="py-2 pr-4">Driver</th>
                <th className="py-2 pr-4">Vehicle</th>
                <th className="py-2 pr-3">Completed</th>
                <th className="py-2 pr-3">Upcoming</th>
                <th className="py-2 pr-3">Cancelled</th>
                <th className="py-2 pr-3">Revenue</th>
                <th className="py-2 pr-3">Commission</th>
                <th className="py-2">Driver Earnings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {analytics.driverPerformance.map((d) => (
                <tr key={d.driverProfileId}>
                  <td className="py-3 pr-4 font-semibold text-ink">
                    <Link
                      href={`/admin/drivers/${d.driverProfileId}`}
                      className="hover:text-primary hover:underline"
                    >
                      {d.driverName}
                    </Link>
                    {d.isRemoved && (
                      <span className="ml-1.5 text-xs text-danger">
                        (Removed)
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{d.vehicleLabel}</td>
                  <td className="py-3 pr-3 font-semibold">{d.completed}</td>
                  <td className="py-3 pr-3">{d.upcoming}</td>
                  <td className="py-3 pr-3">{d.cancelled}</td>
                  <td className="py-3 pr-3 font-bold">
                    {formatCurrency(d.revenue, settings.currency)}
                  </td>
                  <td className="py-3 pr-3 text-slate-600">
                    {formatCurrency(d.commission, settings.currency)}
                  </td>
                  <td className="py-3 font-bold text-cta">
                    {formatCurrency(d.driverEarnings, settings.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
