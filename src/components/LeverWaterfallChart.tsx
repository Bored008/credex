"use client";

import { formatUsd, type AuditCostResult } from "@/lib/cost-engine";

interface LeverWaterfallChartProps {
  audit: AuditCostResult;
}

interface ChartRow {
  label: string;
  start: number;
  end: number;
  valueLabel: string;
  deltaLabel?: string;
  fill: string;
  stroke: string;
}

export function LeverWaterfallChart({ audit }: LeverWaterfallChartProps) {
  const baseline = Math.max(audit.c0BaselineMonthlyUsd, 0.01);

  const rows: ChartRow[] = [
    {
      label: "Baseline (C0)",
      start: 0,
      end: audit.c0BaselineMonthlyUsd,
      valueLabel: formatUsd(audit.c0BaselineMonthlyUsd),
      fill: "#334155",
      stroke: "#1e293b",
    },
    {
      label: "1. Downgrade",
      start: audit.c1AfterDowngradeMonthlyUsd,
      end: audit.c0BaselineMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s1DowngradeMonthlyUsd)}`,
      deltaLabel: `${audit.levers[0]?.savingsPctOfBaseline.toFixed(0)}%`,
      fill: "#10b981",
      stroke: "#047857",
    },
    {
      label: "2. Routing",
      start: audit.c2AfterRoutingMonthlyUsd,
      end: audit.c1AfterDowngradeMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s2RoutingMonthlyUsd)}`,
      deltaLabel: `${audit.levers[1]?.savingsPctOfBaseline.toFixed(0)}%`,
      fill: "#34d399",
      stroke: "#059669",
    },
    {
      label: "3. Caching",
      start: audit.c3AfterCachingMonthlyUsd,
      end: audit.c2AfterRoutingMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s3CachingMonthlyUsd)}`,
      deltaLabel: `${audit.levers[2]?.savingsPctOfBaseline.toFixed(0)}%`,
      fill: "#0ea5e9",
      stroke: "#0369a1",
    },
    {
      label: "4. Batch / Off-Peak",
      start: audit.c4SelfServeMonthlyUsd,
      end: audit.c3AfterCachingMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s4BatchMonthlyUsd)}`,
      deltaLabel: `${audit.levers[3]?.savingsPctOfBaseline.toFixed(0)}%`,
      fill: "#6366f1",
      stroke: "#4338ca",
    },
    {
      label: "Self-Serve (C4)",
      start: 0,
      end: audit.c4SelfServeMonthlyUsd,
      valueLabel: formatUsd(audit.c4SelfServeMonthlyUsd),
      fill: "#475569",
      stroke: "#334155",
    },
    {
      label: "5. Meterline (-20%)",
      start: audit.c5MeterlineMonthlyUsd,
      end: audit.c4SelfServeMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s5MeterlineMonthlyUsd)}`,
      deltaLabel: `${audit.levers[4]?.savingsPctOfBaseline.toFixed(0)}%`,
      fill: "#059669",
      stroke: "#065f46",
    },
    {
      label: "Meterline (C5)",
      start: 0,
      end: audit.c5MeterlineMonthlyUsd,
      valueLabel: formatUsd(audit.c5MeterlineMonthlyUsd),
      fill: "#064e3b",
      stroke: "#022c22",
    },
  ];

  const width = 680;
  const labelWidth = 150;
  const valueWidth = 120;
  const barAreaWidth = width - labelWidth - valueWidth;
  const rowHeight = 38;
  const barHeight = 22;
  const topPad = 16;
  const height = topPad * 2 + rows.length * rowHeight;

  const scaleX = (val: number) =>
    labelWidth + Math.max(0, Math.min(1, val / baseline)) * barAreaWidth;

  return (
    <figure className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[520px] h-auto"
        role="img"
        aria-labelledby="waterfall-title waterfall-desc"
      >
        <title id="waterfall-title">Monthly LLM Spend Waterfall Chart</title>
        <desc id="waterfall-desc">
          Baseline spend of {formatUsd(audit.c0BaselineMonthlyUsd)} reduced across
          model downgrade, smart routing, prompt caching, batch or off-peak
          scheduling, and Meterline committed capacity to{" "}
          {formatUsd(audit.c5MeterlineMonthlyUsd)} per month.
        </desc>

        {/* Baseline grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const x = labelWidth + tick * barAreaWidth;
          return (
            <line
              key={tick}
              x1={x}
              y1={topPad - 6}
              x2={x}
              y2={height - topPad + 6}
              stroke="#e2e8f0"
              strokeWidth={1}
              strokeDasharray={tick === 0 ? undefined : "3 3"}
            />
          );
        })}

        {rows.map((row, idx) => {
          const y = topPad + idx * rowHeight;
          const barY = y + (rowHeight - barHeight) / 2;
          const xStart = scaleX(Math.min(row.start, row.end));
          const xEnd = scaleX(Math.max(row.start, row.end));
          const barW = Math.max(xEnd - xStart, row.end === row.start ? 2 : 4);
          const isTotal =
            row.label.startsWith("Baseline") ||
            row.label.startsWith("Self-Serve") ||
            row.label.startsWith("Meterline (C5)");

          return (
            <g key={row.label}>
              <text
                x={labelWidth - 10}
                y={barY + barHeight / 2 + 4}
                textAnchor="end"
                fill={isTotal ? "#0f172a" : "#334155"}
                fontSize={12}
                fontWeight={isTotal ? 700 : 500}
              >
                {row.label}
              </text>

              <rect
                x={xStart}
                y={barY}
                width={barW}
                height={barHeight}
                rx={4}
                fill={row.fill}
                stroke={row.stroke}
                strokeWidth={0.75}
              />

              <text
                x={width - valueWidth + 12}
                y={barY + barHeight / 2 + 4}
                textAnchor="start"
                fill={isTotal ? "#0f172a" : "#047857"}
                fontSize={12}
                fontWeight={700}
                className="tabular-nums"
              >
                {row.valueLabel}
                {row.deltaLabel ? ` (${row.deltaLabel})` : ""}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Screen-reader friendly reconciliation caption */}
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Additive pipeline — zero double-counting. Each lever runs on the
          remaining spend after the previous lever.
        </span>
        <span className="font-mono text-slate-600">
          Reconciliation diff: ${audit.reconciliationDiffUsd.toExponential(1)}
        </span>
      </figcaption>
    </figure>
  );
}
