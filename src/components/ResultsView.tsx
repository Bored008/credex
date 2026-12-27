"use client";

import {
  formatUsd,
  type AuditCostResult,
  type WorkloadCostResult,
} from "@/lib/cost-engine";
import { LeverWaterfallChart } from "@/components/LeverWaterfallChart";

interface ResultsViewProps {
  audit: AuditCostResult;
  onOpenSaveModal?: () => void;
  isPublicShareView?: boolean;
}

function getWorkloadReason(wl: WorkloadCostResult): string {
  const firstNote = wl.notes[0];
  if (firstNote) {
    return firstNote;
  }

  const changedModel = wl.selectedModel.id !== wl.baselineModel.id;
  if (changedModel && wl.routingApplied && wl.routedModel) {
    return `Moves primary traffic to ${wl.selectedModel.name} at tier ${wl.minQualityTier} and routes ${Math.round(wl.routingEasyShare * 100)}% of simple requests to ${wl.routedModel.name}.`;
  }
  if (changedModel) {
    return `Switches to ${wl.selectedModel.name}, the lowest-cost model that meets the tier ${wl.minQualityTier} quality floor.`;
  }
  if (wl.routingApplied && wl.routedModel) {
    return `Keeps ${wl.selectedModel.name} for hard prompts and routes ${Math.round(wl.routingEasyShare * 100)}% of simple requests to ${wl.routedModel.name}.`;
  }
  if (wl.effectiveCacheHitRate > 0) {
    return `Applies prompt caching at an effective ${Math.round(wl.effectiveCacheHitRate * 100)}% hit rate on repeated prefix tokens.`;
  }
  if (wl.batchMode !== "none") {
    return `Schedules eligible traffic in ${wl.batchMode === "batch" ? "batch" : "off-peak"} mode to reduce per-token cost.`;
  }
  return `Already uses a cost-efficient model for tier ${wl.minQualityTier} traffic.`;
}

function formatCleanNote(text: string): string {
  return text
    .replace(/\u2014|\u2013/g, ", ")
    .replace(/\s-\s/g, ", ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function ResultsView({
  audit,
  onOpenSaveModal,
  isPublicShareView = false,
}: ResultsViewProps) {
  const selfServePct =
    audit.c0BaselineMonthlyUsd > 0
      ? (audit.selfServeSavingsMonthlyUsd / audit.c0BaselineMonthlyUsd) * 100
      : 0;

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      {/* Headline savings summary */}
      <div className="overflow-hidden rounded-xl border border-[#e4e7ec] bg-white">
        <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-6 sm:px-7">
          <div className="max-w-2xl">
            <h2
              id="results-heading"
              className="text-2xl font-semibold tracking-tight text-[#0c1222] sm:text-3xl tabular-nums"
            >
              Save {formatUsd(audit.totalSavingsAnnualUsd)} per year (
              {audit.totalSavingsPct.toFixed(0)}%)
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              Self-serve changes cut your monthly bill from{" "}
              <span className="font-semibold text-[#0c1222] tabular-nums">
                {formatUsd(audit.c0BaselineMonthlyUsd)}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-[#0c1222] tabular-nums">
                {formatUsd(audit.c4SelfServeMonthlyUsd)}
              </span>{" "}
              ({selfServePct.toFixed(0)}% lower). Meterline committed capacity
              takes another 20% off that optimized bill.
            </p>
          </div>

          {!isPublicShareView && onOpenSaveModal && (
            <button
              type="button"
              onClick={onOpenSaveModal}
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#065f46] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#064e3b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              Save &amp; share report
            </button>
          )}
        </div>

        {/* Hairline 3-column KPI strip */}
        <div className="grid grid-cols-1 divide-y divide-[#e4e7ec] border-t border-[#e4e7ec] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-6 py-5 sm:px-7">
            <p className="text-xs font-medium text-[#64748b]">
              Current monthly
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0c1222] tabular-nums">
              {formatUsd(audit.c0BaselineMonthlyUsd)}
              <span className="ml-1 text-sm font-normal text-[#64748b]">
                /mo
              </span>
            </p>
            <p className="mt-1 text-xs text-[#64748b]">
              Baseline across {audit.workloads.length}{" "}
              {audit.workloads.length === 1 ? "workload" : "workloads"}
            </p>
          </div>

          <div className="px-6 py-5 sm:px-7">
            <p className="text-xs font-medium text-[#64748b]">
              Optimized monthly
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0c1222] tabular-nums">
              {formatUsd(audit.c4SelfServeMonthlyUsd)}
              <span className="ml-1 text-sm font-normal text-[#64748b]">
                /mo
              </span>
            </p>
            <p className="mt-1 text-xs text-[#065f46] tabular-nums">
              {formatUsd(audit.c5MeterlineMonthlyUsd)}/mo with Meterline commit
            </p>
          </div>

          <div className="bg-[#ecfdf5]/70 px-6 py-5 sm:px-7">
            <p className="text-xs font-medium text-[#065f46]">
              Annual savings
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#065f46] tabular-nums">
              {formatUsd(audit.totalSavingsAnnualUsd)}
              <span className="ml-1 text-sm font-normal text-[#059669]">
                /yr
              </span>
            </p>
            <p className="mt-1 text-xs text-[#065f46]/90 tabular-nums">
              {formatUsd(audit.selfServeSavingsAnnualUsd)}/yr self-serve alone
            </p>
          </div>
        </div>

        {/* Supporting audit metadata bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e4e7ec] bg-[#f7f8fa] px-6 py-3 text-xs text-[#475569] sm:px-7">
          <div>
            Biggest lever:{" "}
            <span className="font-semibold text-[#0c1222]">
              {audit.topLever.shortLabel}
            </span>{" "}
            <span className="font-medium text-[#065f46] tabular-nums">
              (-{formatUsd(audit.topLever.savingsMonthlyUsd)}/mo)
            </span>
          </div>
          <div className="tabular-nums text-[#64748b]">
            Reconciliation gap: ${audit.reconciliationDiffUsd.toExponential(1)}
          </div>
        </div>
      </div>

      {/* Honest spend-tier callouts */}
      {audit.spendTierCta === "meterline_high" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#065f46]/30 bg-[#0c1222] px-6 py-5 text-white sm:px-7">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-white">
              Monthly savings exceed $1,000, so committed capacity pays back
              right away.
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300 tabular-nums">
              Add Meterline commit to save an extra{" "}
              <span className="font-semibold text-emerald-300">
                {formatUsd(audit.s5MeterlineMonthlyUsd * 12)}/year
              </span>{" "}
              ({formatUsd(audit.s5MeterlineMonthlyUsd)}/mo) on top of your
              self-serve optimizations.
            </p>
          </div>
          {!isPublicShareView && onOpenSaveModal && (
            <button
              type="button"
              onClick={onOpenSaveModal}
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#065f46] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c1222]"
            >
              Get audit and Meterline quote
            </button>
          )}
        </div>
      )}

      {audit.spendTierCta === "lean_stack" && (
        <div className="rounded-xl border border-[#fde68a] bg-[#fffbeb] px-6 py-5 text-[#92400e] sm:px-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[#b45309]">
                  Your estimated savings are under $50 per month.
                </p>
                <span className="shrink-0 rounded-full border border-[#fcd34d] bg-white px-2.5 py-0.5 text-xs font-medium text-[#b45309]">
                  Lean stack
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#92400e]">
                Skip committed capacity and complex routing for now. Keep one
                low-cost model, get notified when provider prices drop for your
                stack, and run this audit again once monthly savings exceed $50
                to $1,000.
              </p>
            </div>
            {!isPublicShareView && onOpenSaveModal && (
              <button
                type="button"
                onClick={onOpenSaveModal}
                aria-label="Tell me when prices drop for my stack"
                className="inline-flex shrink-0 items-center justify-center rounded-lg border border-[#b45309]/30 bg-white px-4 py-2 text-xs font-semibold text-[#b45309] transition hover:bg-[#fef3c7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b45309] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fffbeb]"
              >
                Tell me when prices drop for my stack
              </button>
            )}
          </div>
        </div>
      )}

      {/* Waterfall breakdown */}
      <div className="rounded-xl border border-[#e4e7ec] bg-white p-6 sm:p-7">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-[#0c1222]">
              5-lever waterfall breakdown
            </h3>
            <p className="mt-0.5 text-xs text-[#64748b]">
              Each lever applies to the remaining balance after the previous
              step, with zero double-counting.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[2px] bg-[#0c1222]"
                aria-hidden="true"
              />
              Spend total
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[2px] bg-[#059669]"
                aria-hidden="true"
              />
              Self-serve savings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[2px] bg-[#0f766e]"
                aria-hidden="true"
              />
              Meterline commit
            </span>
          </div>
        </div>
        <LeverWaterfallChart audit={audit} />
      </div>

      {/* Per-workload breakdown */}
      <div className="overflow-hidden rounded-xl border border-[#e4e7ec] bg-white">
        <div className="border-b border-[#e4e7ec] px-6 py-4 sm:px-7">
          <h3 className="text-base font-semibold tracking-tight text-[#0c1222]">
            Workload breakdown and model options
          </h3>
          <p className="mt-0.5 text-xs text-[#64748b]">
            Recommended self-serve changes and the top 3 eligible alternatives
            for each workload.
          </p>
        </div>

        <div className="divide-y divide-[#e4e7ec]">
          {audit.workloads.map((wl) => {
            const selfServeSavingsUsd = Math.max(
              0,
              wl.c0BaselineMonthlyUsd - wl.c4SelfServeMonthlyUsd,
            );
            const selfServeSavingsPct =
              wl.c0BaselineMonthlyUsd > 0
                ? (selfServeSavingsUsd / wl.c0BaselineMonthlyUsd) * 100
                : 0;
            const reason = formatCleanNote(getWorkloadReason(wl));
            const extraNotes = wl.notes.slice(1).map(formatCleanNote);
            const modelChanged = wl.selectedModel.id !== wl.baselineModel.id;

            return (
              <article key={wl.workloadId} className="px-6 py-6 sm:px-7">
                {/* Workload header row */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-semibold text-[#0c1222]">
                        {wl.label}
                      </h4>
                      <span className="rounded-full border border-[#e4e7ec] bg-[#f7f8fa] px-2 py-0.5 text-xs font-medium text-[#475569]">
                        Tier {wl.minQualityTier}+ floor
                      </span>
                      {wl.cliffTriggered && (
                        <span className="rounded-full border border-[#fde68a] bg-[#fffbeb] px-2 py-0.5 text-xs font-medium text-[#b45309]">
                          Context cliff applied
                        </span>
                      )}
                    </div>

                    {/* Current -> recommended change */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      <span className="text-[#475569]">
                        {wl.baselineModel.providerName} {wl.baselineModel.name}
                      </span>
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        className="h-3.5 w-3.5 shrink-0 text-[#94a3b8]"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 8h10m0 0-3.5-3.5M13 8l-3.5 3.5"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span
                        className={
                          modelChanged
                            ? "font-semibold text-[#065f46]"
                            : "font-medium text-[#0c1222]"
                        }
                      >
                        {wl.selectedModel.providerName} {wl.selectedModel.name}
                      </span>
                      {wl.routingApplied && wl.routedModel && (
                        <span className="text-xs text-[#475569]">
                          plus {Math.round(wl.routingEasyShare * 100)}% routed
                          to {wl.routedModel.name}
                        </span>
                      )}
                    </div>

                    {/* 1-sentence reason */}
                    <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#475569]">
                      {reason}
                    </p>
                  </div>

                  {/* Cost and savings summary */}
                  <div className="shrink-0 text-left sm:text-right">
                    <div className="flex items-baseline gap-2 sm:justify-end">
                      {selfServeSavingsUsd > 0.005 && (
                        <span className="text-xs text-[#64748b] line-through tabular-nums">
                          {formatUsd(wl.c0BaselineMonthlyUsd)}/mo
                        </span>
                      )}
                      <span className="text-lg font-semibold text-[#0c1222] tabular-nums">
                        {formatUsd(wl.c4SelfServeMonthlyUsd)}
                        <span className="text-xs font-normal text-[#64748b]">
                          /mo
                        </span>
                      </span>
                    </div>
                    {selfServeSavingsUsd > 0.005 ? (
                      <p className="mt-1 inline-flex items-center rounded-md bg-[#ecfdf5] px-2 py-0.5 text-xs font-medium text-[#065f46] tabular-nums">
                        Saves {formatUsd(selfServeSavingsUsd)}/mo (
                        {selfServeSavingsPct.toFixed(0)}%)
                      </p>
                    ) : (
                      <p className="mt-1 inline-flex items-center rounded-md bg-[#fffbeb] px-2 py-0.5 text-xs font-medium text-[#b45309]">
                        Already optimal self-serve
                      </p>
                    )}
                  </div>
                </div>

                {/* Top 3 comparison table */}
                {wl.topAlternatives.length > 0 && (
                  <div className="mt-5 overflow-x-auto rounded-lg border border-[#e4e7ec]">
                    <table className="w-full min-w-[480px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#e4e7ec] bg-[#f7f8fa] text-[#64748b]">
                          <th
                            scope="col"
                            className="py-2.5 pl-4 pr-3 font-medium"
                          >
                            Model option (top {Math.min(3, wl.topAlternatives.length)})
                          </th>
                          <th scope="col" className="px-3 py-2.5 font-medium">
                            Quality tier
                          </th>
                          <th
                            scope="col"
                            className="px-3 py-2.5 text-right font-medium"
                          >
                            Raw monthly cost
                          </th>
                          <th
                            scope="col"
                            className="py-2.5 pl-3 pr-4 text-right font-medium"
                          >
                            Change vs baseline
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e4e7ec] bg-white">
                        {wl.topAlternatives.slice(0, 3).map((alt, idx) => (
                          <tr
                            key={alt.modelId}
                            className={idx === 0 ? "bg-[#ecfdf5]/35" : ""}
                          >
                            <td className="py-2.5 pl-4 pr-3">
                              <a
                                href={alt.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="font-medium text-[#0c1222] underline decoration-[#cbd5e1] underline-offset-2 transition hover:text-[#065f46] hover:decoration-[#059669]"
                              >
                                {alt.providerName} {alt.name}
                              </a>
                              {idx === 0 && (
                                <span className="ml-2 inline-flex items-center rounded bg-[#ecfdf5] px-1.5 py-0.5 text-[11px] font-medium text-[#065f46]">
                                  Lowest cost
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-[#475569] tabular-nums">
                              Tier {alt.qualityTier}
                            </td>
                            <td className="px-3 py-2.5 text-right font-medium text-[#0c1222] tabular-nums">
                              {formatUsd(alt.monthlyCostUsd)}/mo
                            </td>
                            <td className="py-2.5 pl-3 pr-4 text-right font-medium tabular-nums">
                              {alt.savingsVsBaselineUsd > 0 ? (
                                <span className="text-[#065f46]">
                                  -{formatUsd(alt.savingsVsBaselineUsd)} (
                                  {alt.savingsPct.toFixed(0)}%)
                                </span>
                              ) : (
                                <span className="text-[#64748b]">No change</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Additional audit notes when present */}
                {extraNotes.length > 0 && (
                  <details className="mt-3 text-xs text-[#64748b]">
                    <summary className="cursor-pointer font-medium text-[#475569] hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2">
                      Show {extraNotes.length} additional{" "}
                      {extraNotes.length === 1 ? "detail" : "details"}
                    </summary>
                    <ul className="mt-2 space-y-1 pl-4 text-[#475569] list-disc">
                      {extraNotes.map((note, idx) => (
                        <li key={idx}>{note}</li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
