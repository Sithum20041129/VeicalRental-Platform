"use client";

import * as React from "react";
import { formatCurrency } from "@/lib/money";

export interface DailyMetricPoint {
  dateKey: string;
  label: string;
  bookings: number;
  revenue: number;
}

export function AdminRevenueChart({
  data,
  currency,
  upcomingRevenue,
}: {
  data: DailyMetricPoint[];
  currency: string;
  upcomingRevenue: number;
}) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const maxRevenue = Math.max(1, ...data.map((d) => d.revenue));
  const totalPeriodRevenue = data.reduce((sum, d) => sum + d.revenue, 0);
  const totalPeriodBookings = data.reduce((sum, d) => sum + d.bookings, 0);

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const peakIdx = data.reduce(
    (best, d, i) => (d.revenue > (data[best]?.revenue ?? -1) ? i : best),
    0
  );

  const chartHeight = 180;
  const chartWidth = 640;
  const padLeft = 8;
  const padRight = 8;
  const padTop = 14;
  const padBottom = 26;
  const usableW = chartWidth - padLeft - padRight;
  const usableH = chartHeight - padTop - padBottom;
  const slotW = usableW / Math.max(1, data.length);
  const barW = Math.min(28, Math.max(10, slotW * 0.56));

  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink">
            Booking volume &amp; revenue
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Last {data.length} days across all rental services
          </p>
        </div>

        <div className="flex items-baseline gap-5 text-right">
          {activePoint ? (
            <div>
              <p className="text-xs text-ink-muted">{activePoint.label}</p>
              <p className="font-mono text-base font-semibold tabular-nums text-ink">
                {formatCurrency(activePoint.revenue, currency)}
                <span className="ml-2 font-sans text-xs font-normal text-ink-secondary">
                  {activePoint.bookings} trip{activePoint.bookings === 1 ? "" : "s"}
                </span>
              </p>
            </div>
          ) : (
            <>
              <div>
                <p className="text-xs text-ink-muted">14-day total</p>
                <p className="font-mono text-base font-semibold tabular-nums text-ink">
                  {formatCurrency(totalPeriodRevenue, currency)}
                </p>
              </div>
              <div className="hidden sm:block">
                <p className="text-xs text-ink-muted">Upcoming pipeline</p>
                <p className="font-mono text-base font-semibold tabular-nums text-primary">
                  {formatCurrency(upcomingRevenue, currency)}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-5">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-48 w-full overflow-visible"
          role="img"
          aria-label={`Daily booking revenue chart for the last ${data.length} days totaling ${totalPeriodBookings} bookings`}
        >
          {/* Subtle horizontal gridlines */}
          {[0, 0.33, 0.66, 1].map((ratio) => {
            const y = padTop + usableH * (1 - ratio);
            return (
              <line
                key={ratio}
                x1={padLeft}
                x2={chartWidth - padRight}
                y1={y}
                y2={y}
                stroke="#E5E7EB"
                strokeDasharray={ratio === 0 ? undefined : "3 3"}
                strokeWidth={1}
              />
            );
          })}

          {data.map((d, i) => {
            const xCenter = padLeft + slotW * i + slotW / 2;
            const barH =
              d.revenue > 0
                ? Math.max(6, (d.revenue / maxRevenue) * usableH)
                : 3;
            const y = padTop + usableH - barH;
            const isHovered = hoveredIdx === i;
            const isPeak = i === peakIdx && d.revenue > 0;
            const fill =
              isHovered
                ? "#141923"
                : isPeak
                  ? "#F5B700"
                  : d.revenue > 0
                    ? "#CBD5E1"
                    : "#E5E7EB";

            const showLabel =
              i === 0 ||
              i === data.length - 1 ||
              i % 3 === 0 ||
              isHovered;

            return (
              <g
                key={d.dateKey}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {/* Invisible wider hit target */}
                <rect
                  x={padLeft + slotW * i}
                  y={padTop}
                  width={slotW}
                  height={usableH + padBottom}
                  fill="transparent"
                />
                <rect
                  x={xCenter - barW / 2}
                  y={y}
                  width={barW}
                  height={barH}
                  rx={4}
                  fill={fill}
                  className="transition-colors duration-150"
                />
                {showLabel && (
                  <text
                    x={xCenter}
                    y={chartHeight - 6}
                    textAnchor="middle"
                    className="fill-slate-400 font-mono text-[10px]"
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-ink-muted">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-brand" />
            Peak day
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-slate-300" />
            Daily booked value
          </span>
        </div>
        <span className="font-mono tabular-nums text-ink-secondary">
          {totalPeriodBookings} booking{totalPeriodBookings === 1 ? "" : "s"} in 14d
        </span>
      </div>
    </div>
  );
}
