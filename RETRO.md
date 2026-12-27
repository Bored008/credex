# Retrospective — LLMLeaks

## 1. The hardest bug you hit, and how you found it
The trickiest defect was a combination of **cross-field schema validation and dependent UI state** around `cachedPrefixTokens`. Initially, `WorkloadLineSchema` only checked that `cachedPrefixTokens >= 0` independently of `avgInputTokens`. While auditing the prompt contract against our Zod validator during hardening, I realized both an LLM hallucination *and* a user lowering `avgInputTokens` inside `WorkloadForm.tsx` could produce an impossible workload (`avgInputTokens: 500`, `cachedPrefixTokens: 2000`), silently passing schema validation.

I suspected the cost engine might clamp it internally, which hid the bad data rather than rejecting it at the boundary. I tried auditing every mutation path and API schema at once. What fixed it cleanly was enforcing a `.refine()` invariant (`cachedPrefixTokens <= avgInputTokens`) directly on `WorkloadLineSchema` in `src/lib/schema.ts`, clamping `cachedPrefixTokens` when `avgInputTokens` decreases in `WorkloadForm.tsx`, and locking it down with an explicit regression test in `src/lib/intake-validator.test.ts`. That same hardening pass also caught unescaped HTML interpolation in `src/lib/email.ts`, an unvalidated `Origin` header in `POST /api/reports`, and a hardcoded `504` status for non-timeout LLM failures.

## 2. A decision you reversed during the week, and what changed your mind
Early in planning, I considered adding **Recharts** for the lever contribution chart because it is the default choice in React dashboards. After reviewing the strict **Lighthouse mobile** targets (Performance `≥85`, Accessibility `≥90`, Best Practices `≥90`) and noticing that our visualization only needed a single horizontal additive waterfall showing 5 deterministic savings bars, pulling in a full charting library felt wasteful.

I reversed the decision and wrote a **zero-dependency accessible SVG `LeverWaterfallChart` component** instead. It ships virtually zero extra JavaScript to mobile devices, gives exact ARIA labeling and screen-reader-friendly markup, matches our exact design tokens cleanly, and makes penny-level visual reconciliation (`C0 − S1 − S2 − S3 − S4 − S5 = C5`) completely deterministic with zero runtime layout surprises. I also reversed the earlier idea of using one global `1,024`-token minimum for prompt caching once research showed Anthropic's minimum varies between `512` and `4,096` tokens by model generation—moving `minCacheTokens` onto every model record in `src/data/models.ts` fixed that.

## 3. How your intake prompt evolved
An early version of the plain-English intake prompt asked the model to emit raw JSON matching our field names, without explicitly requiring `inferredFields[]` or forbidding out-of-range prefix lengths and markdown code fences. When testing edge-case inputs like:

> *"We run a support bot on GPT-4-class models, about 40k chats/mo with a huge system prompt."*

an LLM can wrap output in ```` ```json ```` fences, guess token counts silently, invent an uncataloged model ID like `fake/gpt-99-turbo`, or leave `cachedPrefixTokens` larger than `avgInputTokens`.

I evolved `buildIntakeSystemPrompt` in `src/lib/intake-validator.ts` to inject the **exact allowed `MODEL_IDS` list**, forbid prose/fences, state explicit numeric bounds (`0..avgInputTokens`), treat user input strictly as untrusted data (prompt-injection defense), and require listing every guessed default inside `inferredFields[]` so the UI highlights it for human review before running math. On top of that, `parseAndValidateIntake()` strips accidental markdown fences before `JSON.parse` and validates strictly with Zod, returning field-level errors and falling back to the manual form cleanly.

## 4. How you used AI coding tools
I used **Antigravity (with Gemini subagents)** for three specific tasks: (a) cross-checking 2026 provider pricing, caching, and stacking rules alongside official documentation URLs in parallel, (b) scaffolding the Next.js App Router codebase, shared Zod schemas (`src/lib/schema.ts`), deterministic cost engine (`src/lib/cost-engine.ts`), API route handlers, and Vitest test suite, and (c) drafting and auditing structured documentation directly against the repository's actual source files.

What I **did not trust** AI tools with blindly: inventing customer interviews (leaving `CUSTOMER_CONVERSATIONS.md` as an honest template until real calls happen), assuming provider caching and batch discounts stack identically across vendors, marking unverified pricing revisions as browser-checked, or claiming code works without running `tsc`, `lint`, and `vitest`.

Several concrete mistakes were caught and fixed during review: the first pass hardcoded HTTP `504` for *every* upstream LLM error in `POST /api/parse-workload` (instead of distinguishing timeouts `504` from provider failures `502`), left `Origin` header values unvalidated in `POST /api/reports`, skipped HTML escaping in `src/lib/email.ts`, and keyed the `meterline_high` / `lean_stack` callouts off baseline spend rather than projected monthly savings. The hardening pass added `src/app/api/routes.test.ts` and expanded unit checks so behavior is verified deterministically before shipping.

## 5. Self-rating (1–10)
- **Discipline: 5 / 10** — Shipped a solid, well-tested vertical slice on Day 1, but lost momentum across Days 2–5 and compressed deployment, documentation polish, and outreach preparation into the final day. I should have time-boxed real user interviews earlier instead of letting engineering hardening absorb the schedule.
- **Code quality: 8 / 10** — Strict TypeScript, a single shared Zod schema layer, a pure deterministic cost engine with penny-level reconciliation (`C0 − (S1..S5) === C5`), and clean boundary security hardening backed by automated unit and route integration tests across core flows.
- **Design sense: 7 / 10** — Clean high-contrast UI with an accessible zero-dependency SVG waterfall chart and honest `>$1k` / `<$50` callout states, though live mobile visual polish, screenshot verification, and Lighthouse scoring still need a dedicated final pass.
- **Problem-solving: 8 / 10** — Modeled messy real-world provider differences (`minCacheTokens` per model, DeepSeek peak/off-peak windows, non-stacking batch rules, and TTL decay) instead of naive flat percentage discounts, and caught subtle cross-field validation bugs before launch.
- **Product thinking: 8 / 10** — Prioritized user trust through explicit `inferredFields[]` review before math, zero double-counting, PII separation between `reports` and `leads`, an honest lean-stack state with price-drop alert capture, and a clear PLG share loop via `/r/[slug]`.
