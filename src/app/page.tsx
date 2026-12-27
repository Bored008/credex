import { OptimizerApp } from "@/components/OptimizerApp";
import { PRICING_SNAPSHOT_DATE } from "@/data/models";

const FAQS = [
  {
    q: "How do you avoid double-counting savings?",
    a: "Each lever runs sequentially on remaining spend: baseline, downgrade, routing, caching, batch or off-peak, then Meterline 20% commit. The sum of all 5 savings equals baseline minus final spend to within 1e-9 USD.",
  },
  {
    q: "Why does caching sometimes show $0 savings?",
    a: "Two thresholds apply. Your shared prefix must meet the model minimum (512 to 4,096 tokens), and your request rate must keep the cache TTL warm (for example, at least 12 requests per hour for a 5-minute TTL). Output tokens are never discounted.",
  },
  {
    q: "Does DeepSeek have a Batch API?",
    a: "No. DeepSeek does not offer a Batch API. We model DeepSeek's 50% off-peak pricing (nights, weekends, and CN holidays) stacked with automatic prefix caching.",
  },
  {
    q: "What happens if I spend under $50 per month?",
    a: "We state plainly that you do not need a committed-capacity contract or routing infrastructure yet. Use one low-cost model until your bill crosses $500 to $1,000 per month.",
  },
  {
    q: "Are shareable /r/[slug] links safe to post publicly?",
    a: "Yes. Report data and lead contact fields live in separate tables. Public share routes query only the PII-free reports table, so email and company name are never exposed.",
  },
];

function BrandMark() {
  return (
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
  );
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <a
            href="#optimizer"
            className="inline-flex min-h-[40px] items-center gap-2.5 rounded-md pr-1 text-[var(--ink)] transition-opacity hover:opacity-80"
          >
            <BrandMark />
            <span className="text-[15px] font-bold tracking-tight">
              LLMLeaks
            </span>
            <span className="hidden rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted)] sm:inline-block">
              Meterline
            </span>
          </a>

          <nav
            aria-label="Primary"
            className="flex shrink-0 items-center gap-0.5 sm:gap-2"
          >
            <a
              href="#optimizer"
              className="hidden min-h-[40px] items-center rounded-md px-2.5 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--ink)] sm:inline-flex"
            >
              Calculator
            </a>
            <a
              href="#results"
              className="inline-flex min-h-[40px] items-center rounded-md px-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--ink)] sm:px-2.5"
            >
              Results
            </a>
            <a
              href="#faq"
              className="inline-flex min-h-[40px] items-center rounded-md px-2 text-sm font-medium text-[var(--muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--ink)] sm:px-2.5"
            >
              Methodology
            </a>
            <span className="ml-2 hidden border-l border-[var(--border)] pl-4 font-mono text-xs text-[var(--muted)] tabular-nums md:inline-block">
              Rates {PRICING_SNAPSHOT_DATE}
            </span>
          </nav>
        </div>
      </header>

      <main
        id="optimizer"
        className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14"
      >
        <section className="mb-10 border-b border-[var(--border)] pb-8">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-[42px] sm:leading-[1.12]">
              Find where your LLM bill leaks.
            </h1>
            <p className="mt-3.5 text-base leading-relaxed text-[var(--muted)] sm:text-[17px]">
              Audit workloads across OpenAI, Anthropic, Gemini, Mistral,
              DeepSeek, and Groq using real cache minimums, context cliffs, and
              sequential cost math that reconciles to the penny.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent-bright)]"
                aria-hidden="true"
              />
              6 providers modeled
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[var(--accent-bright)]"
                aria-hidden="true"
              />
              5 sequential levers, zero double-counting
            </span>
            <span className="font-mono tabular-nums md:hidden">
              Rates verified {PRICING_SNAPSHOT_DATE}
            </span>
          </div>
        </section>

        <OptimizerApp />

        <section
          id="faq"
          className="mt-16 scroll-mt-20 border-t border-[var(--border)] pt-10"
        >
          <div className="mb-6 max-w-xl">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--ink)]">
              Methodology and FAQ
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              How the cost engine enforces provider rules and avoids inflated
              savings claims.
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="border-t border-[var(--border)] py-5"
              >
                <dt className="text-sm font-semibold text-[var(--ink)]">
                  {item.q}
                </dt>
                <dd className="mt-1.5 max-w-[62ch] text-sm leading-relaxed text-[var(--muted)]">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-medium text-[var(--ink)]">
            LLMLeaks, a deterministic LLM cost optimizer for Meterline.
          </p>
          <p className="tabular-nums">
            Pricing snapshot verified {PRICING_SNAPSHOT_DATE}. Confirm live
            rates on each provider&apos;s official page before committing spend.
          </p>
        </div>
      </footer>
    </div>
  );
}
