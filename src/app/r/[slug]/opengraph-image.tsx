import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/db";
import { calculateAuditCost, formatUsd } from "@/lib/cost-engine";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

interface OgProps {
  params: Promise<{ slug: string }>;
}

export default async function OpengraphImage({ params }: OgProps) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  const headline = report
    ? (() => {
        const audit = calculateAuditCost(report.workloads);
        return {
          savings: `${formatUsd(audit.totalSavingsAnnualUsd)}/yr`,
          pct: `${audit.totalSavingsPct.toFixed(0)}% reduction`,
          lever: audit.topLever.label,
          baseline: `${formatUsd(audit.c0BaselineMonthlyUsd)}/mo`,
          final: `${formatUsd(audit.c5MeterlineMonthlyUsd)}/mo`,
        };
      })()
    : {
        savings: "LLMLeaks Audit",
        pct: "5-Lever Optimization",
        lever: "6 Verified Providers",
        baseline: "Zero double-counting",
        final: "Open math",
      };

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#064e3b",
          color: "#ffffff",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                backgroundColor: "#10b981",
                color: "#022c22",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "22px",
              }}
            >
              LL
            </div>
            <div style={{ fontSize: "28px", fontWeight: 700 }}>
              LLMLeaks by Meterline
            </div>
          </div>
          <div
            style={{
              fontSize: "20px",
              color: "#a7f3d0",
              border: "1px solid #10b981",
              borderRadius: "999px",
              padding: "8px 20px",
            }}
          >
            {headline.pct}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: "26px", color: "#a7f3d0" }}>
            Estimated Annual Savings
          </div>
          <div style={{ fontSize: "88px", fontWeight: 800, lineHeight: 1 }}>
            {headline.savings}
          </div>
          <div style={{ fontSize: "28px", color: "#d1fae5" }}>
            Top lever: {headline.lever}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(167, 243, 208, 0.3)",
            paddingTop: "24px",
            fontSize: "24px",
            color: "#d1fae5",
          }}
        >
          <div>Baseline: {headline.baseline}</div>
          <div>Optimized: {headline.final}</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
