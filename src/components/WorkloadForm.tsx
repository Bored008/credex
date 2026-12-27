"use client";

import { useState } from "react";
import { MODELS } from "@/data/models";
import { TASK_TYPE_LIST } from "@/data/benchmarks";
import {
  DEFAULT_LEAN_WORKLOADS,
  DEFAULT_STARTUP_WORKLOADS,
  type WorkloadLine,
} from "@/lib/schema";

interface WorkloadFormProps {
  workloads: WorkloadLine[];
  onChange: (next: WorkloadLine[]) => void;
}

function createEmptyWorkload(): WorkloadLine {
  return {
    id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: "New workload",
    modelId: "openai/gpt-6.2-sol",
    taskType: "chat",
    qualityPreference: "balanced",
    requestsPerMonth: 50_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 300,
    cachedPrefixTokens: 1_024,
    cacheHitRate: 0.6,
    batchableShare: 0,
    allowProviderSwitch: true,
    enableRouting: true,
  };
}

function parsePositiveNumber(
  value: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

function buildOptionsSummary(wl: WorkloadLine): string {
  const parts: string[] = [];
  if (wl.cachedPrefixTokens > 0) {
    parts.push(
      `${formatNumber(wl.cachedPrefixTokens)} cached tokens (${Math.round(wl.cacheHitRate * 100)}% hit)`,
    );
  } else {
    parts.push("No cached prefix");
  }
  parts.push(`${Math.round(wl.batchableShare * 100)}% batch`);
  parts.push(wl.enableRouting ? "Routing on" : "Routing off");
  if (!wl.allowProviderSwitch) {
    parts.push("Provider locked");
  }
  return parts.join(", ");
}

const inputBaseClass =
  "mt-1.5 min-h-[44px] w-full rounded-lg border border-[#d0d5dd] bg-white px-3 py-2 text-sm text-[#0c1222] transition-colors focus:border-[#065f46] focus:outline-none focus:ring-2 focus:ring-[#065f46]/15 sm:min-h-[38px] sm:py-1.5";

const numberInputClass = `${inputBaseClass} tabular-nums`;

const labelClass = "block text-xs font-medium text-[#334155]";

export function WorkloadForm({ workloads, onChange }: WorkloadFormProps) {
  const [expandedOptions, setExpandedOptions] = useState<
    Record<string, boolean>
  >({});

  function toggleOptions(id: string) {
    setExpandedOptions((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function updateLine(index: number, patch: Partial<WorkloadLine>) {
    onChange(
      workloads.map((wl, i) => {
        if (i !== index) return wl;
        const next = { ...wl, ...patch };
        if (next.cachedPrefixTokens > next.avgInputTokens) {
          next.cachedPrefixTokens = next.avgInputTokens;
        }
        return next;
      }),
    );
  }

  function removeLine(index: number) {
    if (workloads.length <= 1) return;
    onChange(workloads.filter((_, i) => i !== index));
  }

  function duplicateLine(index: number) {
    const source = workloads[index];
    if (!source || workloads.length >= 20) return;
    const copy: WorkloadLine = {
      ...source,
      id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: `${source.label} (copy)`.slice(0, 80),
    };
    const next = [...workloads];
    next.splice(index + 1, 0, copy);
    onChange(next);
  }

  return (
    <section
      aria-labelledby="workload-form-heading"
      className="rounded-xl border border-[#e4e7ec] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-xl">
          <h2
            id="workload-form-heading"
            className="text-base font-semibold tracking-tight text-[#0c1222]"
          >
            Your workloads
          </h2>
          <p className="mt-1 text-sm text-[#525e70]">
            Changes save locally in your browser and recalculate right away.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_STARTUP_WORKLOADS)}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#e4e7ec] bg-[#f7f8fa] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#cbd5e1] hover:bg-[#eef1f5] hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065f46]/25 sm:min-h-[36px]"
          >
            Startup preset
          </button>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_LEAN_WORKLOADS)}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[#e4e7ec] bg-[#f7f8fa] px-3 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:border-[#cbd5e1] hover:bg-[#eef1f5] hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065f46]/25 sm:min-h-[36px]"
          >
            Indie preset
          </button>
          <button
            type="button"
            onClick={() => onChange([...workloads, createEmptyWorkload()])}
            disabled={workloads.length >= 20}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#065f46] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065f46] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[36px]"
          >
            Add workload
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {workloads.map((wl, idx) => {
          const isExpanded = Boolean(expandedOptions[wl.id]);
          const optionsPanelId = `wl-options-${wl.id}`;

          return (
            <fieldset
              key={wl.id}
              className="rounded-xl border border-[#e4e7ec] bg-[#f7f8fa]/60"
            >
              <legend className="sr-only">Workload {idx + 1}</legend>

              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e7ec] px-4 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md border border-[#e4e7ec] bg-white px-1.5 text-xs font-semibold text-[#525e70] tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`wl-label-${wl.id}`}
                      className="sr-only"
                    >
                      Workload {idx + 1} name
                    </label>
                    <input
                      id={`wl-label-${wl.id}`}
                      type="text"
                      maxLength={80}
                      value={wl.label}
                      placeholder="Workload name"
                      onChange={(e) =>
                        updateLine(idx, { label: e.target.value })
                      }
                      className="min-h-[36px] w-full max-w-md rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-[#0c1222] transition-colors hover:border-[#d0d5dd] hover:bg-white focus:border-[#065f46] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#065f46]/15"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => duplicateLine(idx)}
                    disabled={workloads.length >= 20}
                    className="inline-flex min-h-[36px] items-center rounded-md px-2.5 py-1 text-xs font-medium text-[#525e70] transition-colors hover:bg-white hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065f46]/25 disabled:opacity-40 sm:min-h-[32px]"
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    disabled={workloads.length <= 1}
                    className="inline-flex min-h-[36px] items-center rounded-md px-2.5 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/25 disabled:opacity-40 sm:min-h-[32px]"
                  >
                    Remove
                  </button>
                </div>
              </div>

              <div className="space-y-4 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label
                      htmlFor={`wl-model-${wl.id}`}
                      className={labelClass}
                    >
                      Current model
                    </label>
                    <select
                      id={`wl-model-${wl.id}`}
                      value={wl.modelId}
                      onChange={(e) =>
                        updateLine(idx, { modelId: e.target.value })
                      }
                      className={inputBaseClass}
                    >
                      {MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.providerName} {m.name} (${m.inputUsdPer1M} / $
                          {m.outputUsdPer1M})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor={`wl-task-${wl.id}`} className={labelClass}>
                      Task type
                    </label>
                    <select
                      id={`wl-task-${wl.id}`}
                      value={wl.taskType}
                      onChange={(e) =>
                        updateLine(idx, {
                          taskType: e.target.value as WorkloadLine["taskType"],
                        })
                      }
                      className={inputBaseClass}
                    >
                      {TASK_TYPE_LIST.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-1">
                    <label
                      htmlFor={`wl-quality-${wl.id}`}
                      className={labelClass}
                    >
                      Quality bar
                    </label>
                    <select
                      id={`wl-quality-${wl.id}`}
                      value={wl.qualityPreference}
                      onChange={(e) =>
                        updateLine(idx, {
                          qualityPreference: e.target
                            .value as WorkloadLine["qualityPreference"],
                        })
                      }
                      className={inputBaseClass}
                    >
                      <option value="frontier">Frontier only (Tier 3)</option>
                      <option value="balanced">Balanced (Tier 2 or higher)</option>
                      <option value="cheapest">Cheapest safe option</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-[#e4e7ec] pt-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor={`wl-req-${wl.id}`} className={labelClass}>
                      Requests per month
                    </label>
                    <input
                      id={`wl-req-${wl.id}`}
                      type="number"
                      min={1}
                      max={1_000_000_000}
                      value={wl.requestsPerMonth}
                      onChange={(e) =>
                        updateLine(idx, {
                          requestsPerMonth: parsePositiveNumber(
                            e.target.value,
                            wl.requestsPerMonth,
                            1,
                            1_000_000_000,
                          ),
                        })
                      }
                      className={numberInputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor={`wl-in-${wl.id}`} className={labelClass}>
                      Average input tokens
                    </label>
                    <input
                      id={`wl-in-${wl.id}`}
                      type="number"
                      min={1}
                      max={2_000_000}
                      value={wl.avgInputTokens}
                      onChange={(e) =>
                        updateLine(idx, {
                          avgInputTokens: parsePositiveNumber(
                            e.target.value,
                            wl.avgInputTokens,
                            1,
                            2_000_000,
                          ),
                        })
                      }
                      className={numberInputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor={`wl-out-${wl.id}`} className={labelClass}>
                      Average output tokens
                    </label>
                    <input
                      id={`wl-out-${wl.id}`}
                      type="number"
                      min={1}
                      max={500_000}
                      value={wl.avgOutputTokens}
                      onChange={(e) =>
                        updateLine(idx, {
                          avgOutputTokens: parsePositiveNumber(
                            e.target.value,
                            wl.avgOutputTokens,
                            1,
                            500_000,
                          ),
                        })
                      }
                      className={numberInputClass}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#e4e7ec]">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={optionsPanelId}
                  onClick={() => toggleOptions(wl.id)}
                  className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#f0f2f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#065f46]/25 sm:min-h-[40px]"
                >
                  <span className="text-xs font-medium text-[#0c1222]">
                    Caching, batch, and routing
                  </span>
                  <span className="flex items-center gap-2 text-xs text-[#525e70] tabular-nums">
                    <span className="hidden sm:inline">
                      {buildOptionsSummary(wl)}
                    </span>
                    <span className="font-medium text-[#065f46]">
                      {isExpanded ? "Hide" : "Edit"}
                    </span>
                  </span>
                </button>

                {isExpanded && (
                  <div
                    id={optionsPanelId}
                    className="space-y-4 border-t border-[#e4e7ec] bg-white px-4 py-4 rounded-b-xl"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor={`wl-prefix-${wl.id}`}
                          className={labelClass}
                        >
                          Cached prefix tokens
                        </label>
                        <input
                          id={`wl-prefix-${wl.id}`}
                          type="number"
                          min={0}
                          max={wl.avgInputTokens}
                          value={wl.cachedPrefixTokens}
                          onChange={(e) =>
                            updateLine(idx, {
                              cachedPrefixTokens: parsePositiveNumber(
                                e.target.value,
                                wl.cachedPrefixTokens,
                                0,
                                wl.avgInputTokens,
                              ),
                            })
                          }
                          className={numberInputClass}
                        />
                        <p className="mt-1 text-xs text-[#64748b] tabular-nums">
                          Max {formatNumber(wl.avgInputTokens)} tokens
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor={`wl-hit-${wl.id}`}
                          className={labelClass}
                        >
                          Cache hit rate (%)
                        </label>
                        <input
                          id={`wl-hit-${wl.id}`}
                          type="number"
                          min={0}
                          max={100}
                          value={Math.round(wl.cacheHitRate * 100)}
                          onChange={(e) =>
                            updateLine(idx, {
                              cacheHitRate:
                                parsePositiveNumber(e.target.value, 0, 0, 100) /
                                100,
                            })
                          }
                          className={numberInputClass}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`wl-batch-${wl.id}`}
                          className={labelClass}
                        >
                          Batch or off-peak share (%)
                        </label>
                        <input
                          id={`wl-batch-${wl.id}`}
                          type="number"
                          min={0}
                          max={100}
                          value={Math.round(wl.batchableShare * 100)}
                          onChange={(e) =>
                            updateLine(idx, {
                              batchableShare:
                                parsePositiveNumber(e.target.value, 0, 0, 100) /
                                100,
                            })
                          }
                          className={numberInputClass}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#e4e7ec] pt-3">
                      <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-[#334155] sm:min-h-[32px]">
                        <input
                          type="checkbox"
                          checked={wl.allowProviderSwitch}
                          onChange={(e) =>
                            updateLine(idx, {
                              allowProviderSwitch: e.target.checked,
                            })
                          }
                          className="h-4 w-4 rounded border-[#d0d5dd] text-[#065f46] accent-[#065f46] focus:ring-[#065f46]"
                        />
                        Allow provider switch
                      </label>
                      <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm text-[#334155] sm:min-h-[32px]">
                        <input
                          type="checkbox"
                          checked={wl.enableRouting}
                          onChange={(e) =>
                            updateLine(idx, { enableRouting: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-[#d0d5dd] text-[#065f46] accent-[#065f46] focus:ring-[#065f46]"
                        />
                        Enable smart routing
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}
