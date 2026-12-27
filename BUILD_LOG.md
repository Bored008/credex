# Build Log — LLMLeaks

> **Assignment**: Meterline Round 1 Web Development Intern Take-Home (LLM Cost Optimizer)
> **Timeline**: `2026-12-22` → `2026-12-27 23:59 IST`

## Day 1 — 2026-12-22
**Hours worked:** 7
**Shipped today:** Initialized git repository on `main` with Next.js App Router, strict TypeScript, Tailwind CSS v4, Zod, Vitest, ESLint, and GitHub Actions CI (`.github/workflows/ci.yml`). Implemented the 6-provider pricing catalog (`src/data/models.ts`), quality tier benchmarks (`src/data/benchmarks.ts`), shared Zod schemas (`src/lib/schema.ts`), pure deterministic 5-lever cost engine (`src/lib/cost-engine.ts`), and LLM intake validator (`src/lib/intake-validator.ts`). Built guarded APIs (`POST /api/parse-workload` and `POST /api/reports`) with env-var Postgres/Upstash/Resend adapters, UI components (`IntakeBox`, `WorkloadForm` with `localStorage`, `ResultsView`, accessible SVG `LeverWaterfallChart`, `SaveReportModal`), and shareable `/r/[slug]` + dynamic `next/og` routes. Hardened prefix bounds, email HTML escaping, `Origin` validation, `502` vs `504` status codes, and `globalThis` dev fallbacks. Reached 21 passing Vitest tests and passing `lint`, `type-check`, and `build` across 7 Conventional Commits. Started `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `TESTS.md`, `ARCHITECTURE.md`, `LANDING_COPY.md`, and `README.md`.
**Learned:** Provider caching and batch rules cannot be modeled with one global constant—Anthropic's minimum cache threshold varies by generation (`512`–`4,096`), OpenAI/Groq do not stack batch with caching while Anthropic/Mistral/Gemini 3+ do, and DeepSeek uses peak/off-peak windows instead of a Batch API.
**Stuck on:** Still needed external service credentials (Supabase/Neon, Upstash, Resend, LLM key) for live deployment verification and needed to spot-check a few revision-level pricing numbers directly in the browser.
**Tomorrow:** Push to public GitHub, provision live services, deploy on Vercel, and start outreach for 3 real customer interviews.

## Day 2 — 2026-12-23
**Hours worked:** 0
**Shipped today:** No commits or code changes (away from the project due to schedule constraints).
**Learned:** Leaving deployment and customer outreach until later increases risk against the 5-day commit streak and real-interview requirements.
**Stuck on:** Schedule gap paused progress on live deploy and interviews.
**Tomorrow:** Resume with GitHub remote setup, Vercel deployment, and interview outreach.

## Day 3 — 2026-12-24
**Hours worked:** 0
**Shipped today:** No commits or code changes (holiday / off day).
**Learned:** Front-loading the working MVP on Day 1 kept the codebase green and unblocked, even though progress paused.
**Stuck on:** None technically; still needed live env vars and 3 real user calls.
**Tomorrow:** Deploy live and conduct customer interviews.

## Day 4 — 2026-12-25
**Hours worked:** 0
**Shipped today:** No commits or code changes (holiday / off day).
**Learned:** None today.
**Stuck on:** Compressing remaining entrepreneurial docs, deployment, and interviews into the final window.
**Tomorrow:** Finish entrepreneurial docs, deploy, and run Lighthouse audit.

## Day 5 — 2026-12-26
**Hours worked:** 0
**Shipped today:** No commits or code changes (off day before final submission sprint).
**Learned:** Honest build logs are better than padded entries—recording off days transparently makes the true timeline clear.
**Stuck on:** Only Day 6 left to ship GitHub remote, CI, live deploy, entrepreneurial docs, interviews, media, and submission.
**Tomorrow:** Final sprint to push to GitHub, finish all required root Markdown files, deploy live, verify CI/Lighthouse, record real interviews, and submit before 11:59 PM IST.

## Day 6 — 2026-12-27
**Hours worked:** 4 *(in progress)*
**Shipped today:** Updated `.gitignore` to exclude local `graphify-out/` artifacts. Drafted `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, and `RETRO.md` matching assignment word-count limits. Updated `BUILD_LOG.md` to exact Day 1–6 format. Wired GitHub remote `https://github.com/Bored008/credex.git` and pushed `main` to trigger GitHub Actions CI.
**Learned:** Keeping docs concise and tightly tied to the actual cost-engine code (e.g., non-stacking formulas, `.refine()` invariants, `502` vs `504` fix) avoids generic filler and directly answers rubric questions.
**Stuck on:** Remaining final-day checklist items before 11:59 PM IST: live Vercel env vars/deploy, Lighthouse mobile verification, screenshots + demo video in `README.md`, and 3 real customer conversations in `CUSTOMER_CONVERSATIONS.md`.
**Tomorrow:** Submit completed Google Form before `2026-12-27 23:59 IST`.
