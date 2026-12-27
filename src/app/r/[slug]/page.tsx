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
    return { title: "Report not found | LLMLeaks" };
  }

  const audit = calculateAuditCost(report.workloads);
  const title = `Save ${formatUsd(audit.totalSavingsAnnualUsd)}/yr (${audit.totalSavingsPct.toFixed(0)}%) | LLMLeaks Audit`;
  const description = `Biggest lever: ${audit.topLever.label}. Baseline ${formatUsd(audit.c0BaselineMonthlyUsd)}/mo reduced to ${formatUsd(audit.c5MeterlineMonthlyUsd)}/mo with Meterline.`;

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
  const createdDate = report.createdAt.slice(0, 10);

  return (
    <div className="min-h-screen bg-[#f7f8fa] text-[#0c1222]">
      <header className="border-b border-[#e4e7ec] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect x="3" y="4" width="4" height="16" rx="1" fill="#0c1222" />
              <rect x="10" y="9" width="4" height="11" rx="1" fill="#065f46" />
              <rect x="17" y="14" width="4" height="6" rx="1" fill="#059669" />
            </svg>
            <span className="text-sm font-semibold tracking-tight text-[#0c1222]">
              LLMLeaks
            </span>
          </Link>

          <Link
            href="/"
            className="rounded-lg bg-[#0c1222] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[#1e293b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
          >
            Run your own audit
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#0c1222] sm:text-3xl">
              LLM cost optimization report
            </h1>
            <p className="mt-1.5 text-sm text-[#475569]">
              Deterministic 5-lever snapshot. Email and company name are
              stripped from this public link.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-[#e4e7ec] bg-white px-2.5 py-1 font-mono text-[#475569]">
              {report.slug}
            </span>
            <span className="rounded-full border border-[#a7f3d0] bg-[#ecfdf5] px-2.5 py-1 font-medium text-[#065f46] tabular-nums">
              Generated {createdDate}
            </span>
          </div>
        </div>

        <ResultsView audit={audit} isPublicShareView />

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#e4e7ec] pt-6 text-xs text-[#64748b]">
          <p>
            Calculated with penny-reconciled pricing rules across 6 LLM
            providers.
          </p>
          <Link
            href="/"
            className="font-medium text-[#065f46] hover:text-[#064e3b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
          >
            Audit your own workloads
          </Link>
        </footer>
      </main>
    </div>
  );
}
