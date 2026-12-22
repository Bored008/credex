"use client";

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
    label: "New Workload",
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

function parsePositiveNumber(value: string, fallback: number, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

export function WorkloadForm({ workloads, onChange }: WorkloadFormProps) {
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
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="workload-form-heading"
            className="text-base font-semibold text-slate-900"
          >
            Your LLM workloads
          </h2>
          <p className="text-sm text-slate-600">
            All changes persist locally in your browser and recalculate
            instantly with zero API calls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_STARTUP_WORKLOADS)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Load Startup Preset (&gt;$1k/mo)
          </button>
          <button
            type="button"
            onClick={() => onChange(DEFAULT_LEAN_WORKLOADS)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Load Indie Preset (&lt;$50/mo)
          </button>
          <button
            type="button"
            onClick={() => onChange([...workloads, createEmptyWorkload()])}
            disabled={workloads.length >= 20}
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            + Add workload
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {workloads.map((wl, idx) => (
          <fieldset
            key={wl.id}
            className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
          >
            <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Workload #{idx + 1}
            </legend>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor={`wl-label-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Workload name
                </label>
                <input
                  id={`wl-label-${wl.id}`}
                  type="text"
                  maxLength={80}
                  value={wl.label}
                  onChange={(e) =>
                    updateLine(idx, { label: e.target.value })
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor={`wl-model-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Current model
                </label>
                <select
                  id={`wl-model-${wl.id}`}
                  value={wl.modelId}
                  onChange={(e) => updateLine(idx, { modelId: e.target.value })}
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  {MODELS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.providerName} · {m.name} (${m.inputUsdPer1M}/${m.outputUsdPer1M})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`wl-task-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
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
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  {TASK_TYPE_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`wl-quality-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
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
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  <option value="frontier">Must stay frontier (Tier 3)</option>
                  <option value="balanced">Good enough is fine (Tier 2+)</option>
                  <option value="cheapest">Cheapest that works (Safety floor)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor={`wl-req-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Requests / month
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
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor={`wl-in-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Avg input tokens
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
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor={`wl-out-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Avg output tokens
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
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor={`wl-prefix-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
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
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor={`wl-hit-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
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
                        parsePositiveNumber(e.target.value, 0, 0, 100) / 100,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor={`wl-batch-${wl.id}`}
                  className="block text-xs font-medium text-slate-700"
                >
                  Batch / off-peak share (%)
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
                        parsePositiveNumber(e.target.value, 0, 0, 100) / 100,
                    })
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={wl.allowProviderSwitch}
                    onChange={(e) =>
                      updateLine(idx, { allowProviderSwitch: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  Allow provider switch
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={wl.enableRouting}
                    onChange={(e) =>
                      updateLine(idx, { enableRouting: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                  />
                  Enable smart routing
                </label>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => duplicateLine(idx)}
                  disabled={workloads.length >= 20}
                  className="rounded px-2 py-1 font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-40"
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => removeLine(idx)}
                  disabled={workloads.length <= 1}
                  className="rounded px-2 py-1 font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            </div>
          </fieldset>
        ))}
      </div>
    </section>
  );
}
