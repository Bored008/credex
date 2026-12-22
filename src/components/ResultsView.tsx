"use client";

import { formatUsd, type AuditCostResult } from "@/lib/cost-engine";
import { LeverWaterfallChart } from "@/components/LeverWaterfallChart";

interface ResultsViewProps {
  audit: AuditCostResult;
  onOpenSaveModal?: () => void;
  isPublicShareView?: boolean;
}

export function ResultsView({
  audit,
  onOpenSaveModal,
  isPublicShareView = false,
}: ResultsViewProps) {
  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      {/* Headline KPI Summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Deterministic 5-Lever Audit
            </p>
            <h2
              id="results-heading"
              className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl tabular-nums"
            >
              Save up to {formatUsd(audit.totalSavingsAnnualUsd)}/year (
              {audit.totalSavingsPct.toFixed(0)}%)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Self-serve optimizations alone cut your bill from{" "}
              <span className="font-mono font-semibold text-slate-900">
                {formatUsd(audit.c0BaselineMonthlyUsd)}/mo
              </span>{" "}
              to{" "}
              <span className="font-mono font-semibold text-slate-900">
                {formatUsd(audit.c4SelfServeMonthlyUsd)}/mo
              </span>
              . Meterline committed capacity takes another 20% off that
              optimized bill.
            </p>
          </div>

          {!isPublicShareView && onOpenSaveModal && (
            <button
              type="button"
              onClick={onOpenSaveModal}
              className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
            >
              Save &amp; Share Report
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-medium text-slate-500">Baseline (C0)</p>
            <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
              {formatUsd(audit.c0BaselineMonthlyUsd)}
              <span className="text-xs font-normal text-slate-500">/mo</span>
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-medium text-slate-500">Self-Serve (C4)</p>
            <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
              {formatUsd(audit.c4SelfServeMonthlyUsd)}
              <span className="text-xs font-normal text-slate-500">/mo</span>
            </p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5">
            <p className="text-xs font-medium text-emerald-800">
              With Meterline (C5)
            </p>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-950 tabular-nums">
              {formatUsd(audit.c5MeterlineMonthlyUsd)}
              <span className="text-xs font-normal text-emerald-700">/mo</span>
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-medium text-slate-500">Biggest Lever</p>
            <p className="mt-1 text-base font-bold text-slate-900">
              {audit.topLever.shortLabel}
            </p>
            <p className="font-mono text-xs text-emerald-700 tabular-nums">
              -{formatUsd(audit.topLever.savingsMonthlyUsd)}/mo
            </p>
          </div>
        </div>

        {/* Honest Spend-Tier CTA */}
        {audit.spendTierCta === "meterline_high" && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-950 px-4 py-3.5 text-white">
            <div>
              <p className="text-sm font-semibold">
                You spend over $1,000/month on LLM APIs — committed capacity
                pays off immediately.
              </p>
              <p className="text-xs text-emerald-100/90">
                Lock in an extra{" "}
                <span className="font-mono font-semibold">
                  {formatUsd(audit.s5MeterlineMonthlyUsd * 12)}/yr
                </span>{" "}
                via Meterline on top of your self-serve optimizations.
              </p>
            </div>
            {!isPublicShareView && onOpenSaveModal && (
              <button
                type="button"
                onClick={onOpenSaveModal}
                className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-emerald-950 hover:bg-emerald-400"
              >
                Get this audit + Meterline quote
              </button>
            )}
          </div>
        )}

        {audit.spendTierCta === "lean_stack" && (
          <div className="mt-5 rounded-lg border border-slate-300 bg-slate-100 px-4 py-3.5 text-slate-800">
            <p className="text-sm font-semibold">
              Honest check: your bill is already under $50/month.
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              You do not need a committed-capacity contract or complex routing
              infrastructure right now. Stick with a single cheap model, keep
              your prompts tidy, and revisit optimization once monthly spend
              crosses $500–$1,000.
            </p>
          </div>
        )}
      </div>

      {/* Waterfall Visualization */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">
          5-Lever Waterfall Breakdown
        </h3>
        <div className="mt-4">
          <LeverWaterfallChart audit={audit} />
        </div>
      </div>

      {/* Per-Workload Details & Top-3 Alternatives */}
      <div className="space-y-4">
        {audit.workloads.map((wl) => (
          <article
            key={wl.workloadId}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {wl.label}
                </h3>
                <p className="text-xs text-slate-500">
                  {wl.baselineModel.providerName} {wl.baselineModel.name} →{" "}
                  <span className="font-semibold text-emerald-700">
                    {wl.selectedModel.providerName} {wl.selectedModel.name}
                  </span>
                  {wl.routingApplied && wl.routedModel
                    ? ` + ${Math.round(wl.routingEasyShare * 100)}% routed to ${wl.routedModel.name}`
                    : ""}
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <span className="text-xs text-slate-500 line-through">
                  {formatUsd(wl.c0BaselineMonthlyUsd)}/mo
                </span>{" "}
                <span className="text-sm font-bold text-emerald-800">
                  {formatUsd(wl.c4SelfServeMonthlyUsd)}/mo
                </span>
                <span className="ml-1 text-xs text-slate-500">(self-serve)</span>
              </div>
            </div>

            {wl.topAlternatives.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">
                        Top eligible alternatives (Tier {wl.minQualityTier}+)
                      </th>
                      <th className="py-2 px-3 font-medium">Tier</th>
                      <th className="py-2 px-3 text-right font-medium">
                        Raw Monthly Cost
                      </th>
                      <th className="py-2 pl-3 text-right font-medium">
                        vs. Baseline
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {wl.topAlternatives.map((alt) => (
                      <tr key={alt.modelId}>
                        <td className="py-2 pr-3">
                          <a
                            href={alt.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
                          >
                            {alt.providerName} · {alt.name}
                          </a>
                        </td>
                        <td className="py-2 px-3 text-slate-600">
                          Tier {alt.qualityTier}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-slate-900 tabular-nums">
                          {formatUsd(alt.monthlyCostUsd)}
                        </td>
                        <td className="py-2 pl-3 text-right font-mono text-emerald-700 tabular-nums">
                          {alt.savingsVsBaselineUsd > 0
                            ? `-${formatUsd(alt.savingsVsBaselineUsd)} (${alt.savingsPct.toFixed(0)}%)`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {wl.notes.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                {wl.notes.map((note, idx) => (
                  <li key={idx}>• {note}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
