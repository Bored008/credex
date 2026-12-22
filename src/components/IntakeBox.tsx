"use client";

import { useState } from "react";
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
  "We run 200k support chats/month on Claude Sonnet 5.6 with ~3k input and 400 output tokens (2k system prompt cached), plus 50k nightly classification jobs on GPT-6.2 Sol.",
  "Internal PR review agent on GPT-6.3 Astra: 10k runs/month, 15k input tokens, 1.5k output tokens. Code quality must stay frontier.",
];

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
      setError("Describe your workload in at least 10 characters.");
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
            "AI intake is unavailable right now. Please edit the workload lines manually below.",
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
        "Could not reach the AI intake endpoint. You can continue using the manual form below.",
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
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="ai-intake-heading"
            className="text-base font-semibold text-slate-900"
          >
            Describe your LLM workload in plain English
          </h2>
          <p className="text-sm text-slate-600">
            Optional AI helper extracts structured rows — you review every
            inferred field before any math runs.
          </p>
        </div>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          Server-side &amp; capped
        </span>
      </div>

      <form onSubmit={handleParse} className="mt-3 space-y-3">
        <div>
          <label htmlFor="intake-textarea" className="sr-only">
            Plain English workload description
          </label>
          <textarea
            id="intake-textarea"
            rows={3}
            maxLength={INTAKE_TEXT_MAX_CHARS}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Example: 200k support chats/mo on Claude Sonnet 5.6 (3k in, 400 out, 2k cached system prompt)..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((sample, i) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setText(sample);
                    setError(null);
                  }}
                  className="underline decoration-slate-300 underline-offset-2 hover:text-slate-800"
                >
                  Try example {i + 1}
                </button>
              ))}
            </div>
            <span className="tabular-nums">
              {text.length}/{INTAKE_TEXT_MAX_CHARS}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Extracting…" : "Parse workload"}
          </button>
          <span className="text-xs text-slate-500">
            Prefer zero AI? Edit the deterministic form directly below.
          </span>
        </div>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
        >
          {error}
        </div>
      )}

      {pending && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
          <h3 className="text-sm font-semibold text-emerald-950">
            Review extracted workloads before applying ({pending.workloads.length})
          </h3>
          {pending.inferredFields.length > 0 && (
            <div className="mt-2 space-y-1">
              <p className="text-xs font-medium text-emerald-900">
                Fields inferred by AI (double-check these in the form):
              </p>
              <ul className="list-disc space-y-0.5 pl-5 text-xs text-emerald-900">
                {pending.inferredFields.map((entry, idx) => (
                  <li key={`${entry.workloadIndex}-${entry.field}-${idx}`}>
                    <span className="font-mono font-semibold">
                      #{entry.workloadIndex + 1} {entry.field}
                    </span>
                    : {entry.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {pending.assumptions.length > 0 && (
            <p className="mt-2 text-xs text-emerald-800">
              Assumptions: {pending.assumptions.join(" · ")}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleConfirmApply}
              className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              Apply to workload form
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
              className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-900 hover:bg-emerald-50"
            >
              Discard
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
