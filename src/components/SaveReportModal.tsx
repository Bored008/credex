"use client";

import { useEffect, useRef, useState } from "react";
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

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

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
        setError(data.error || "Could not save report. Try again.");
        return;
      }

      setResult({
        shareUrl: data.shareUrl,
        sharePath: data.sharePath,
        emailSent: Boolean(data.emailSent),
        persistenceMode: data.persistenceMode || "memory",
      });
    } catch {
      setError("Network error while saving the report. Try again.");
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

  function handleBackdropClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1222]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-report-title"
        aria-describedby="save-report-desc"
        className="w-full max-w-md rounded-xl border border-[#e4e7ec] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="save-report-title"
              className="text-lg font-semibold tracking-tight text-[#0c1222]"
            >
              Save &amp; share report
            </h2>
            <p
              id="save-report-desc"
              className="mt-1 text-xs leading-relaxed text-[#64748b]"
            >
              Email and company name are stripped from public links.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748b] transition hover:bg-[#f7f8fa] hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M4 4l8 8M12 4l-8 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        {!result ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#e4e7ec] bg-[#f7f8fa] px-3 py-2.5 text-xs text-[#0c1222]">
              <input
                type="checkbox"
                checked={includeLead}
                onChange={(e) => setIncludeLead(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#cbd5e1] accent-[#065f46] text-[#065f46] focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-1"
              />
              <span>
                Email me this link and optional Meterline quote details
              </span>
            </label>

            {includeLead && (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="lead-email"
                    className="block text-xs font-medium text-[#0c1222]"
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
                    className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0c1222] placeholder:text-[#94a3b8] focus:border-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]/25"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="lead-company"
                      className="block text-xs font-medium text-[#0c1222]"
                    >
                      Company (optional)
                    </label>
                    <input
                      id="lead-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Acme Corp"
                      className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0c1222] placeholder:text-[#94a3b8] focus:border-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]/25"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="lead-role"
                      className="block text-xs font-medium text-[#0c1222]"
                    >
                      Role (optional)
                    </label>
                    <input
                      id="lead-role"
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="CTO, Eng Lead"
                      className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0c1222] placeholder:text-[#94a3b8] focus:border-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]/25"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="lead-spend"
                    className="block text-xs font-medium text-[#0c1222]"
                  >
                    Monthly LLM spend band
                  </label>
                  <select
                    id="lead-spend"
                    value={spendBand}
                    onChange={(e) => setSpendBand(e.target.value as SpendBand)}
                    className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-3 py-2 text-sm text-[#0c1222] focus:border-[#059669] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]/25"
                  >
                    <option value="under_50">Under $50/mo</option>
                    <option value="50_to_500">$50 to $500/mo</option>
                    <option value="500_to_1000">$500 to $1,000/mo</option>
                    <option value="1000_to_5000">$1,000 to $5,000/mo</option>
                    <option value="5000_to_50000">$5,000 to $50,000/mo</option>
                    <option value="over_50000">Over $50,000/mo</option>
                  </select>
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-[#e4e7ec] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#e4e7ec] bg-white px-3.5 py-2 text-xs font-medium text-[#475569] transition hover:bg-[#f7f8fa] hover:text-[#0c1222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#065f46] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#064e3b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2 disabled:opacity-60"
              >
                {submitting ? "Creating link..." : "Create shareable link"}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-[#a7f3d0] bg-[#ecfdf5] p-3.5">
              <p className="text-xs font-semibold text-[#065f46]">
                Public report link ready
              </p>
              <p className="mt-1.5 break-all font-mono text-xs text-[#064e3b]">
                {result.shareUrl}
              </p>
              {result.emailSent ? (
                <p className="mt-2 text-xs text-[#065f46]">
                  Sent a copy to your inbox.
                </p>
              ) : (
                <p className="mt-2 text-xs text-[#475569]">
                  Email delivery skipped. Configure <code>RESEND_API_KEY</code>{" "}
                  in production.
                </p>
              )}
              {result.persistenceMode === "memory" && (
                <p className="mt-1 text-[11px] text-[#b45309]">
                  Dev mode: saved in memory. Set <code>DATABASE_URL</code> for
                  persistent Postgres storage.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#e4e7ec] pt-4">
              <a
                href={result.sharePath}
                className="rounded-lg border border-[#e4e7ec] bg-white px-3.5 py-2 text-xs font-medium text-[#0c1222] transition hover:bg-[#f7f8fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
              >
                Open report
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="rounded-lg bg-[#0c1222] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#1e293b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
              >
                {copied ? "Copied" : "Copy share link"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
