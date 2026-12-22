import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicReportBySlug } from "@/lib/db";
import { calculateAuditCost, formatUsd } from "@/lib/cost-engine";
import { ResultsView } from "@/components/ResultsView";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);
  if (!report) {
    return { title: "Report not found — LLMLeaks" };
  }

  const audit = calculateAuditCost(report.workloads);
  const title = `Save ${formatUsd(audit.totalSavingsAnnualUsd)}/yr (${audit.totalSavingsPct.toFixed(0)}%) — LLMLeaks Audit`;
  const description = `Biggest lever: ${audit.topLever.label}. Baseline ${formatUsd(audit.c0BaselineMonthlyUsd)}/mo → ${formatUsd(audit.c5MeterlineMonthlyUsd)}/mo with Meterline.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SharedReportPage({ params }: PageProps) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  if (!report) {
    notFound();
  }

  const audit = calculateAuditCost(report.workloads);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 font-mono text-xs font-bold text-white">
              LL
            </span>
            <span className="text-sm font-bold tracking-tight text-slate-900">
              LLMLeaks
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Run your own audit
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-xs text-slate-500">
              Shared report · {report.slug} · PII stripped
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              LLM Cost Optimization Snapshot
            </h1>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
            Generated {report.createdAt.slice(0, 10)}
          </span>
        </div>

        <ResultsView audit={audit} isPublicShareView />
      </main>
    </div>
  );
}
