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
  kind: "total" | "savings" | "meterline";
  fill: string;
  connectorFrom?: number;
}

export function LeverWaterfallChart({ audit }: LeverWaterfallChartProps) {
  const baseline = Math.max(audit.c0BaselineMonthlyUsd, 0.01);

  const rows: ChartRow[] = [
    {
      label: "Baseline bill",
      start: 0,
      end: audit.c0BaselineMonthlyUsd,
      valueLabel: formatUsd(audit.c0BaselineMonthlyUsd),
      kind: "total",
      fill: "#0c1222",
    },
    {
      label: "Model downgrade",
      start: audit.c1AfterDowngradeMonthlyUsd,
      end: audit.c0BaselineMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s1DowngradeMonthlyUsd)}`,
      deltaLabel: `${audit.levers[0]?.savingsPctOfBaseline.toFixed(0) ?? "0"}%`,
      kind: "savings",
      fill: "#059669",
      connectorFrom: audit.c0BaselineMonthlyUsd,
    },
    {
      label: "Smart routing",
      start: audit.c2AfterRoutingMonthlyUsd,
      end: audit.c1AfterDowngradeMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s2RoutingMonthlyUsd)}`,
      deltaLabel: `${audit.levers[1]?.savingsPctOfBaseline.toFixed(0) ?? "0"}%`,
      kind: "savings",
      fill: "#10b981",
      connectorFrom: audit.c1AfterDowngradeMonthlyUsd,
    },
    {
      label: "Prompt caching",
      start: audit.c3AfterCachingMonthlyUsd,
      end: audit.c2AfterRoutingMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s3CachingMonthlyUsd)}`,
      deltaLabel: `${audit.levers[2]?.savingsPctOfBaseline.toFixed(0) ?? "0"}%`,
      kind: "savings",
      fill: "#0d9488",
      connectorFrom: audit.c2AfterRoutingMonthlyUsd,
    },
    {
      label: "Batch or off-peak",
      start: audit.c4SelfServeMonthlyUsd,
      end: audit.c3AfterCachingMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s4BatchMonthlyUsd)}`,
      deltaLabel: `${audit.levers[3]?.savingsPctOfBaseline.toFixed(0) ?? "0"}%`,
      kind: "savings",
      fill: "#14b8a6",
      connectorFrom: audit.c3AfterCachingMonthlyUsd,
    },
    {
      label: "Self-serve total",
      start: 0,
      end: audit.c4SelfServeMonthlyUsd,
      valueLabel: formatUsd(audit.c4SelfServeMonthlyUsd),
      kind: "total",
      fill: "#475569",
      connectorFrom: audit.c4SelfServeMonthlyUsd,
    },
    {
      label: "Meterline commit",
      start: audit.c5MeterlineMonthlyUsd,
      end: audit.c4SelfServeMonthlyUsd,
      valueLabel: `-${formatUsd(audit.s5MeterlineMonthlyUsd)}`,
      deltaLabel: `${audit.levers[4]?.savingsPctOfBaseline.toFixed(0) ?? "0"}%`,
      kind: "meterline",
      fill: "#0f766e",
      connectorFrom: audit.c4SelfServeMonthlyUsd,
    },
    {
      label: "Final monthly bill",
      start: 0,
      end: audit.c5MeterlineMonthlyUsd,
      valueLabel: formatUsd(audit.c5MeterlineMonthlyUsd),
      kind: "total",
      fill: "#064e3b",
      connectorFrom: audit.c5MeterlineMonthlyUsd,
    },
  ];

  const width = 720;
  const labelWidth = 152;
  const valueWidth = 148;
  const rightPad = 12;
  const barAreaWidth = width - labelWidth - valueWidth - rightPad;
  const rowHeight = 40;
  const barHeight = 20;
  const topPad = 28;
  const bottomPad = 16;
  const height = topPad + bottomPad + rows.length * rowHeight;

  const scaleX = (val: number) =>
    labelWidth + Math.max(0, Math.min(1, val / baseline)) * barAreaWidth;

  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <figure className="w-full">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[540px]"
          role="img"
          aria-labelledby="waterfall-title waterfall-desc"
          style={{ fontFamily: "var(--font-inter), Inter, system-ui, sans-serif" }}
        >
          <title id="waterfall-title">Monthly LLM spend waterfall chart</title>
          <desc id="waterfall-desc">
            Baseline monthly spend of {formatUsd(audit.c0BaselineMonthlyUsd)}{" "}
            reduced by model downgrade ({formatUsd(audit.s1DowngradeMonthlyUsd)}),
            smart routing ({formatUsd(audit.s2RoutingMonthlyUsd)}), prompt
            caching ({formatUsd(audit.s3CachingMonthlyUsd)}), batch or off-peak
            scheduling ({formatUsd(audit.s4BatchMonthlyUsd)}), and Meterline
            committed capacity ({formatUsd(audit.s5MeterlineMonthlyUsd)}) to a
            final monthly bill of {formatUsd(audit.c5MeterlineMonthlyUsd)}.
          </desc>

          {/* Hairline vertical grid lines and axis labels */}
          {ticks.map((tick) => {
            const x = labelWidth + tick * barAreaWidth;
            const tickValue = tick * audit.c0BaselineMonthlyUsd;
            const anchor =
              tick === 0 ? "start" : tick === 1 ? "end" : "middle";

            return (
              <g key={tick}>
                <line
                  x1={x}
                  y1={topPad - 4}
                  x2={x}
                  y2={height - bottomPad + 4}
                  stroke={tick === 0 ? "#cbd5e1" : "#e4e7ec"}
                  strokeWidth={1}
                  strokeDasharray={tick === 0 ? undefined : "2 3"}
                />
                <text
                  x={x}
                  y={topPad - 12}
                  textAnchor={anchor}
                  fill="#64748b"
                  fontSize={10.5}
                  fontWeight={500}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {formatUsd(tickValue)}
                </text>
              </g>
            );
          })}

          {rows.map((row, idx) => {
            const y = topPad + idx * rowHeight;
            const barY = y + (rowHeight - barHeight) / 2;
            const xStart = scaleX(Math.min(row.start, row.end));
            const xEnd = scaleX(Math.max(row.start, row.end));
            const rawWidth = xEnd - xStart;
            const barW =
              row.end === row.start ? 2 : Math.max(rawWidth, 3);
            const isTotal = row.kind === "total";
            const isSubtotalDivider = idx === 4 || idx === 6;

            return (
              <g key={row.label}>
                {/* Subtle row divider before subtotal and final rows */}
                {isSubtotalDivider && (
                  <line
                    x1={0}
                    y1={y + rowHeight}
                    x2={width}
                    y2={y + rowHeight}
                    stroke="#e4e7ec"
                    strokeWidth={1}
                  />
                )}

                {/* Connector guide from previous row end to current row anchor */}
                {row.connectorFrom !== undefined && idx > 0 && (
                  <line
                    x1={scaleX(row.connectorFrom)}
                    y1={y - (rowHeight - barHeight) / 2}
                    x2={scaleX(row.connectorFrom)}
                    y2={barY}
                    stroke="#94a3b8"
                    strokeWidth={1}
                    strokeDasharray="2 2"
                  />
                )}

                {/* Row label */}
                <text
                  x={labelWidth - 14}
                  y={barY + barHeight / 2 + 4}
                  textAnchor="end"
                  fill={isTotal ? "#0c1222" : "#475569"}
                  fontSize={12}
                  fontWeight={isTotal ? 600 : 400}
                >
                  {row.label}
                </text>

                {/* Bar */}
                <rect
                  x={xStart}
                  y={barY}
                  width={barW}
                  height={barHeight}
                  rx={3}
                  fill={row.fill}
                />

                {/* Direct value column on the right for zero overlap */}
                <text
                  x={width - rightPad}
                  y={barY + barHeight / 2 + 4}
                  textAnchor="end"
                  fill={
                    isTotal
                      ? "#0c1222"
                      : row.kind === "meterline"
                        ? "#0f766e"
                        : "#065f46"
                  }
                  fontSize={12}
                  fontWeight={isTotal ? 600 : 500}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {row.valueLabel}
                  {row.deltaLabel ? ` (${row.deltaLabel})` : ""}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e4e7ec] pt-3 text-xs text-[#64748b]">
        <span>
          Percentages show each lever as a share of the{" "}
          <span className="tabular-nums">
            {formatUsd(audit.c0BaselineMonthlyUsd)}/mo
          </span>{" "}
          baseline bill.
        </span>
        <span className="tabular-nums text-[#475569]">
          Reconciled to ${audit.reconciliationDiffUsd.toExponential(1)}
        </span>
      </figcaption>

      {/* Accessible data table fallback */}
      <details className="mt-3 text-xs text-[#64748b]">
        <summary className="cursor-pointer font-medium text-[#475569] hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2">
          View waterfall data table
        </summary>
        <div className="mt-2 overflow-x-auto rounded-lg border border-[#e4e7ec]">
          <table className="w-full min-w-[400px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#e4e7ec] bg-[#f7f8fa] text-[#64748b]">
                <th scope="col" className="py-2 pl-3 pr-3 font-medium">
                  Step
                </th>
                <th
                  scope="col"
                  className="px-3 py-2 text-right font-medium"
                >
                  Monthly change
                </th>
                <th
                  scope="col"
                  className="py-2 pl-3 pr-3 text-right font-medium"
                >
                  Remaining bill
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e4e7ec] bg-white">
              <tr>
                <td className="py-2 pl-3 pr-3 font-medium text-[#0c1222]">
                  Baseline bill
                </td>
                <td className="px-3 py-2 text-right text-[#64748b]">
                  Start
                </td>
                <td className="py-2 pl-3 pr-3 text-right font-medium text-[#0c1222] tabular-nums">
                  {formatUsd(audit.c0BaselineMonthlyUsd)}
                </td>
              </tr>
              {audit.levers.map((lever) => (
                <tr key={lever.id}>
                  <td className="py-2 pl-3 pr-3 text-[#475569]">
                    {lever.label}
                  </td>
                  <td className="px-3 py-2 text-right font-medium text-[#065f46] tabular-nums">
                    -{formatUsd(lever.savingsMonthlyUsd)} (
                    {lever.savingsPctOfBaseline.toFixed(0)}%)
                  </td>
                  <td className="py-2 pl-3 pr-3 text-right text-[#0c1222] tabular-nums">
                    {formatUsd(lever.costAfterMonthlyUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
