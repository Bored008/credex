"use client";

import { useState } from "react";
import { MODELS } from "@/data/models";
import {
  INTAKE_TEXT_MAX_CHARS,
  type InferredFieldEntry,
  type WorkloadLine,
} from "@/lib/schema";

interface IntakeBoxProps {
  onApplyWorkloads: (
    workloads: WorkloadLine[],
    inferredFields: InferredFieldEntry[],
    assumptions: string[],
  ) => void;
}

const EXAMPLE_PROMPTS = [
  {
    label: "Support chats and nightly jobs",
    text: "We run 200k support chats/month on Claude Sonnet 5.6 with ~3k input and 400 output tokens (2k system prompt cached), plus 50k nightly classification jobs on GPT-6.2 Sol.",
  },
  {
    label: "PR review agent",
    text: "Internal PR review agent on GPT-6.3 Astra: 10k runs/month, 15k input tokens, 1.5k output tokens. Code quality must stay frontier.",
  },
];

const FIELD_LABELS: Record<string, string> = {
  label: "Workload name",
  modelId: "Current model",
  taskType: "Task type",
  qualityPreference: "Quality bar",
  requestsPerMonth: "Requests per month",
  avgInputTokens: "Average input tokens",
  avgOutputTokens: "Average output tokens",
  cachedPrefixTokens: "Cached prefix tokens",
  cacheHitRate: "Cache hit rate",
  batchableShare: "Batch share",
  allowProviderSwitch: "Provider switching",
  enableRouting: "Smart routing",
};

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

function getModelDisplayName(modelId: string): string {
  const match = MODELS.find((m) => m.id === modelId);
  return match ? `${match.providerName} ${match.name}` : modelId;
}

export function IntakeBox({ onApplyWorkloads }: IntakeBoxProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{
    workloads: WorkloadLine[];
    inferredFields: InferredFieldEntry[];
    assumptions: string[];
  } | null>(null);

  async function handleParse(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(null);

    if (text.trim().length < 10) {
      setError("Enter at least 10 characters describing your workload.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        workloads?: WorkloadLine[];
        inferredFields?: InferredFieldEntry[];
        assumptions?: string[];
      };

      if (!res.ok || !data.ok || !data.workloads) {
        setError(
          data.error ||
            "Automatic parsing is unavailable right now. Edit the workload rows directly below.",
        );
        return;
      }

      setPending({
        workloads: data.workloads,
        inferredFields: data.inferredFields ?? [],
        assumptions: data.assumptions ?? [],
      });
    } catch {
      setError(
        "Could not reach the parser endpoint. Edit the workload rows directly below.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleConfirmApply() {
    if (!pending) return;
    onApplyWorkloads(
      pending.workloads,
      pending.inferredFields,
      pending.assumptions,
    );
    setPending(null);
    setText("");
  }

  return (
    <section
      aria-labelledby="ai-intake-heading"
      className="rounded-xl border border-[#e4e7ec] bg-white p-5 sm:p-6"
    >
      <div className="max-w-2xl">
        <h2
          id="ai-intake-heading"
          className="text-base font-semibold tracking-tight text-[#0c1222]"
        >
          Describe your workload
        </h2>
        <p className="mt-1 text-sm text-[#525e70]">
          Paste plain English to draft structured rows. You review every
          inferred value before applying it to the form.
        </p>
      </div>

      <form onSubmit={handleParse} className="mt-4 space-y-3">
        <div>
          <label htmlFor="intake-textarea" className="sr-only">
            Plain English workload description
          </label>
          <textarea
            id="intake-textarea"
            rows={3}
            maxLength={INTAKE_TEXT_MAX_CHARS}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            placeholder="200k support chats per month on Claude Sonnet 5.6, 3k input tokens, 400 output tokens, 2k cached system prompt."
            className="min-h-[104px] w-full resize-y rounded-lg border border-[#d0d5dd] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#0c1222] placeholder:text-[#8491a3] transition-colors focus:border-[#065f46] focus:outline-none focus:ring-2 focus:ring-[#065f46]/15"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#64748b]">Try an example:</span>
              {EXAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setText(sample.text);
                    setError(null);
                    setPending(null);
                  }}
                  className="inline-flex min-h-[36px] items-center rounded-md border border-[#e4e7ec] bg-[#f7f8fa] px-2.5 py-1 text-xs font-medium text-[#334155] transition-colors hover:border-[#cbd5e1] hover:bg-[#eef1f5] hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065f46]/25 sm:min-h-[30px]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#64748b] tabular-nums">
              {formatNumber(text.length)} / {formatNumber(INTAKE_TEXT_MAX_CHARS)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#065f46] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065f46] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px]"
          >
            {loading ? "Parsing workload..." : "Parse workload"}
          </button>
          <span className="text-xs text-[#64748b]">
            Or skip parsing and edit the rows below.
          </span>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950"
        >
          {error}
        </div>
      )}

      {pending && (
        <div className="mt-4 rounded-lg border border-[#a7f3d0] bg-[#ecfdf5]/60 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#064e3b]">
              Review {pending.workloads.length} extracted{" "}
              {pending.workloads.length === 1 ? "workload" : "workloads"}
            </h3>
            <span className="text-xs text-[#065f46]">
              Nothing changes until you apply
            </span>
          </div>

          <ul className="mt-3 divide-y divide-[#a7f3d0]/70 rounded-lg border border-[#a7f3d0]/80 bg-white">
            {pending.workloads.map((wl, i) => (
              <li
                key={`${wl.id}-${i}`}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3.5 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-[#0c1222]">
                    {i + 1}. {wl.label}
                  </p>
                  <p className="text-xs text-[#525e70]">
                    {getModelDisplayName(wl.modelId)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#334155] tabular-nums">
                  <span>{formatNumber(wl.requestsPerMonth)} req/mo</span>
                  <span>{formatNumber(wl.avgInputTokens)} in</span>
                  <span>{formatNumber(wl.avgOutputTokens)} out</span>
                </div>
              </li>
            ))}
          </ul>

          {pending.inferredFields.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-medium text-[#064e3b]">
                Inferred values to verify after applying
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-[#065f46]">
                {pending.inferredFields.map((entry, idx) => (
                  <li
                    key={`${entry.workloadIndex}-${entry.field}-${idx}`}
                    className="flex flex-wrap items-baseline gap-x-1.5"
                  >
                    <span className="font-medium text-[#064e3b]">
                      Workload {entry.workloadIndex + 1},{" "}
                      {FIELD_LABELS[entry.field] ?? entry.field}:
                    </span>
                    <span className="text-[#065f46]/90">{entry.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {pending.assumptions.length > 0 && (
            <div className="mt-3 border-t border-[#a7f3d0]/70 pt-2.5">
              <p className="text-xs font-medium text-[#064e3b]">Assumptions</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-[#065f46]">
                {pending.assumptions.map((assumption, idx) => (
                  <li key={idx}>{assumption}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmApply}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#065f46] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065f46] focus-visible:ring-offset-2 sm:min-h-[36px]"
            >
              Apply workloads
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#d0d5dd] bg-white px-4 py-2 text-xs font-medium text-[#334155] transition-colors hover:bg-[#f7f8fa] hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#065f46]/25 sm:min-h-[36px]"
            >
              Discard
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
