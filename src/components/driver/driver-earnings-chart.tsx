"use client";

import * as React from "react";
import { formatCurrency } from "@/lib/money";

export interface MonthlyEarningPoint {
  monthKey: string;
  label: string;
  trips: number;
  earnings: number;
  isCurrent: boolean;
}

export function DriverEarningsChart({
  data,
  currency,
}: {
  data: MonthlyEarningPoint[];
  currency: string;
}) {
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);

  const maxEarnings = Math.max(1, ...data.map((d) => d.earnings));
  const totalSixMonths = data.reduce((sum, d) => sum + d.earnings, 0);
  const totalTrips = data.reduce((sum, d) => sum + d.trips, 0);
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  const chartHeight = 168;
  const chartWidth = 480;
  const padLeft = 10;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 26;
  const usableW = chartWidth - padLeft - padRight;
  const usableH = chartHeight - padTop - padBottom;
  const slotW = usableW / Math.max(1, data.length);
  const barW = Math.min(36, Math.max(16, slotW * 0.48));

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(17,24,39,0.04)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">
            Monthly net payouts
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Last 6 months of completed trips
          </p>
        </div>

        <div className="text-right">
          {activePoint ? (
            <>
              <p className="text-xs text-ink-muted">{activePoint.label}</p>
              <p className="font-mono text-base font-semibold tabular-nums text-ink">
                {formatCurrency(activePoint.earnings, currency)}
                <span className="ml-1.5 font-sans text-xs font-normal text-ink-secondary">
                  ({activePoint.trips} trip{activePoint.trips === 1 ? "" : "s"})
                </span>
              </p>
            </>
          ) : (
            <>
              <p className="text-xs text-ink-muted">6-month total</p>
              <p className="font-mono text-base font-semibold tabular-nums text-ink">
                {formatCurrency(totalSixMonths, currency)}
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-4">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-44 w-full overflow-visible"
          role="img"
          aria-label={`Monthly net payouts for the last 6 months totaling ${totalTrips} completed trips`}
        >
          {[0, 0.5, 1].map((ratio) => {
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
              d.earnings > 0
                ? Math.max(6, (d.earnings / maxEarnings) * usableH)
                : 3;
            const y = padTop + usableH - barH;
            const isHovered = hoveredIdx === i;
            const fill = isHovered
              ? "#141923"
              : d.isCurrent
                ? "#F5B700"
                : d.earnings > 0
                  ? "#CBD5E1"
                  : "#E5E7EB";

            return (
              <g
                key={d.monthKey}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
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
                  rx={5}
                  fill={fill}
                  className="transition-colors duration-150"
                />
                <text
                  x={xCenter}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  className={`font-mono text-[11px] ${
                    d.isCurrent || isHovered
                      ? "fill-slate-800 font-semibold"
                      : "fill-slate-400"
                  }`}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-border pt-3 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-brand" />
          Current month
        </span>
        <span className="font-mono tabular-nums text-ink-secondary">
          {totalTrips} completed trip{totalTrips === 1 ? "" : "s"}
        </span>
      </div>
    </div>
  );
}
