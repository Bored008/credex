import { OptimizerApp } from "@/components/OptimizerApp";
import { PRICING_SNAPSHOT_DATE } from "@/data/models";

const FAQS = [
  {
    q: "How do you avoid double-counting savings?",
    a: "Every lever runs sequentially on the remaining spend: Baseline (C0) → Downgrade (C1) → Routing (C2) → Caching (C3) → Batch/Off-Peak (C4) → Meterline 20% commit (C5). The sum of all 5 savings always equals C0 minus C5 to within 1e-9 USD.",
  },
  {
    q: "Why does caching sometimes show $0 savings?",
    a: "Two real-world gates: your shared prefix must meet the model's minimum token threshold (512 to 4,096 tokens), and your request cadence must keep the cache TTL warm (e.g., at least 12 req/hr for a 5-minute TTL). Output tokens are never discounted.",
  },
  {
    q: "Do you pretend DeepSeek has a Batch API?",
    a: "No. DeepSeek does not offer a Batch API. We explicitly model DeepSeek's 50% off-peak pricing (nights, weekends, CN holidays) stacked with automatic prefix caching.",
  },
  {
    q: "What happens if I spend under $50/month?",
    a: "We tell you plainly that you do not need a committed-capacity contract or routing infrastructure yet. Stick with one cheap model until your bill crosses $500–$1,000/month.",
  },
  {
    q: "Are shareable /r/[slug] links safe to post publicly?",
    a: "Yes. Report data and lead contact fields live in separate tables. Public share routes only query the PII-free reports table, so email and company name are never exposed.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-700 font-mono text-xs font-bold text-white">
              LL
            </span>
            <span className="text-sm font-bold tracking-tight text-slate-900">
              LLMLeaks
            </span>
            <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
              by Meterline
            </span>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <a href="#optimizer" className="hover:text-slate-900">
              Calculator
            </a>
            <a href="#faq" className="hover:text-slate-900">
              FAQ
            </a>
            <span className="font-mono text-[11px] text-slate-500">
              Pricing: {PRICING_SNAPSHOT_DATE}
            </span>
          </nav>
        </div>
      </header>

      <main id="optimizer" className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        {/* Hero: ≤10w headline, ≤25w subhead */}
        <section className="mb-10 max-w-3xl">
          <p className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            6 Verified Providers · Zero Double-Counting · Open Math
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Find where your LLM bill leaks.
          </h1>
          <p className="mt-3 text-lg text-slate-600">
            Audit your API workloads across OpenAI, Anthropic, Gemini, Mistral,
            DeepSeek, and Groq using real cache minimums, context cliffs, and
            honest stacking rules.
          </p>
        </section>

        <OptimizerApp />

        {/* FAQ */}
        <section id="faq" className="mt-14 border-t border-slate-200 pt-10">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            Methodology &amp; FAQ
          </h2>
          <dl className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <dt className="text-sm font-semibold text-slate-900">
                  {item.q}
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:px-6">
          <p>
            LLMLeaks · Deterministic LLM Cost Optimizer built for Meterline.
          </p>
          <p>
            Pricing snapshot verified {PRICING_SNAPSHOT_DATE}. Estimates are
            directional; confirm live rates on each provider&apos;s official page.
          </p>
        </div>
      </footer>
    </div>
  );
}
