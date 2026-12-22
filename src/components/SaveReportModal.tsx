"use client";

import { useState } from "react";
import type { SpendBandSchema, WorkloadLine } from "@/lib/schema";
import type { z } from "zod";

type SpendBand = z.infer<typeof SpendBandSchema>;

interface SaveReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  workloads: WorkloadLine[];
}

export function SaveReportModal({
  isOpen,
  onClose,
  workloads,
}: SaveReportModalProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<SpendBand>("1000_to_5000");
  const [includeLead, setIncludeLead] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    shareUrl: string;
    sharePath: string;
    emailSent: boolean;
    persistenceMode: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workloads,
          lead:
            includeLead && email.trim()
              ? {
                  email: email.trim(),
                  company: company.trim() || undefined,
                  role: role.trim() || undefined,
                  spendBand,
                }
              : undefined,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        shareUrl?: string;
        sharePath?: string;
        emailSent?: boolean;
        persistenceMode?: string;
      };

      if (!res.ok || !data.ok || !data.shareUrl || !data.sharePath) {
        setError(data.error || "Could not save report. Please try again.");
        return;
      }

      setResult({
        shareUrl: data.shareUrl,
        sharePath: data.sharePath,
        emailSent: Boolean(data.emailSent),
        persistenceMode: data.persistenceMode || "memory",
      });
    } catch {
      setError("Network error saving report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-report-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2
              id="save-report-title"
              className="text-lg font-semibold text-slate-900"
            >
              Save &amp; share this audit
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Shareable links strip all email and company fields automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            ✕
          </button>
        </div>

        {!result ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={includeLead}
                onChange={(e) => setIncludeLead(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              Email me the link &amp; optional Meterline quote details
            </label>

            {includeLead && (
              <>
                <div>
                  <label
                    htmlFor="lead-email"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Work email
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="lead-company"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Company (optional)
                    </label>
                    <input
                      id="lead-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lead-role"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Role (optional)
                    </label>
                    <input
                      id="lead-role"
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="CTO, Eng Lead"
                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="lead-spend"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Monthly LLM spend band
                  </label>
                  <select
                    id="lead-spend"
                    value={spendBand}
                    onChange={(e) => setSpendBand(e.target.value as SpendBand)}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  >
                    <option value="under_50">Under $50/mo</option>
                    <option value="50_to_500">$50–$500/mo</option>
                    <option value="500_to_1000">$500–$1,000/mo</option>
                    <option value="1000_to_5000">$1,000–$5,000/mo</option>
                    <option value="5000_to_50000">$5,000–$50,000/mo</option>
                    <option value="over_50000">Over $50,000/mo</option>
                  </select>
                </div>
              </>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {submitting ? "Generating link…" : "Create shareable link"}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs font-semibold text-emerald-900">
                Shareable PII-free report created
              </p>
              <p className="mt-1 break-all font-mono text-xs text-emerald-800">
                {result.shareUrl}
              </p>
              {result.emailSent ? (
                <p className="mt-1 text-xs text-emerald-700">
                  We emailed a copy to your inbox.
                </p>
              ) : (
                <p className="mt-1 text-xs text-slate-600">
                  Email delivery skipped (configure <code>RESEND_API_KEY</code>{" "}
                  in production).
                </p>
              )}
              {result.persistenceMode === "memory" && (
                <p className="mt-1 text-[11px] text-amber-800">
                  Dev mode: stored in memory (set <code>DATABASE_URL</code> for
                  persistent Postgres storage).
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <a
                href={result.sharePath}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Open report
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {copied ? "Copied!" : "Copy share link"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
