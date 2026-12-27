# LLMLeaks — Deterministic LLM Cost Optimizer

Free, transparent LLM API cost optimizer built for **Meterline**. Audit your monthly workloads across **6 verified providers** (OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, Groq) using a penny-reconciled 5-lever pipeline with zero double-counting.

## Current Implementation Status
- **Pure deterministic 5-lever cost engine** (`src/lib/cost-engine.ts`):
  1. Model downgrade (respecting task safety floors)
  2. Smart routing (with rule-based `$0` vs classifier overhead)
  3. Prompt caching (`minCacheTokens` gate + TTL cadence decay; never discounts output tokens)
  4. Batch / off-peak (accurate stacking matrix; models DeepSeek off-peak instead of a fake Batch API)
  5. Meterline committed capacity (`20%` off the optimized self-serve bill `C4`, never off bloated `C0`)
- **Penny reconciliation invariant**: `C0 - (S1 + S2 + S3 + S4 + S5) === C5` within `1e-9`.
- **Optional server-side AI intake** (`POST /api/parse-workload`) with 2,000-char cap, 8s timeout, Upstash IP rate limit, atomic UTC daily spend cap, strict Zod validation, `inferredFields[]` review gate, and clean fallback when `ENABLE_AI_INTAKE=false`.
- **Multi-line workload editor** with `localStorage` v1 persistence and honest monthly-savings tier CTAs (`>$1,000/mo` vs `<$50/mo`).
- **Zero-dependency accessible SVG waterfall chart** (`LeverWaterfallChart.tsx`).
- **Shareable PII-free report URLs** (`/r/[slug]`) with dynamic `next/og` OpenGraph savings cards.

## Deployment & Demo Links (To Be Filled In)
- **Live URL**: _Pending — paste the real deployed Vercel/production URL here after deploying._
- **Screenshots**: _Pending — add real desktop and mobile screenshots after deployment._
- **Demo Video**: _Pending — paste the real walkthrough video link here after recording._

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

All external services (Postgres, Upstash Redis, Resend, LLM intake key) are optional in local dev — safe in-memory fallbacks and `ENABLE_AI_INTAKE=false` let the app run immediately with zero secrets.

## Verification

```bash
npm run lint
npm run type-check
npm test
npm run build
```

## Key Architectural Trade-Offs
1. **Zero LLM math**: LLMs only extract plain-English descriptions into Zod-validated JSON; every dollar figure comes from pure TypeScript math.
2. **Additive pipeline over independent percentages**: Levers run sequentially (`C0 → C1 → C2 → C3 → C4 → C5`) so headline savings never exceed 100% or double-count overlapping discounts.
3. **Zero-dependency SVG chart**: Avoids heavy charting libraries to keep the client bundle tiny for mobile Lighthouse performance.
4. **Isolated `reports` vs `leads` tables**: Public `/r/[slug]` routes only query `reports`, structurally guaranteeing email and company fields cannot leak.
5. **Conservative honesty over inflated savings**: Low-traffic TTL decay, non-stacking OpenAI/Groq rules, DeepSeek off-peak semantics, and a candid `<$50/mo` "you don't need Meterline yet" state build trust with technical buyers.

## Engineering Docs
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — system diagram, data isolation, and scaling plan
- [`PRICING_SOURCES.md`](PRICING_SOURCES.md) — per-model pricing snapshot & official URLs (`2026-12-22`)
- [`MODEL_TIERS.md`](MODEL_TIERS.md) — quality tier floors & benchmark citations
- [`PROMPTS.md`](PROMPTS.md) — exact intake prompt, guards & failure tests
- [`TESTS.md`](TESTS.md) — automated test suite inventory
- [`LANDING_COPY.md`](LANDING_COPY.md) — hero, subhead, CTAs, and FAQs
- [`BUILD_LOG.md`](BUILD_LOG.md) — chronological daily engineering log
- [`CUSTOMER_CONVERSATIONS.md`](CUSTOMER_CONVERSATIONS.md) — empty template awaiting 3 real interviews
