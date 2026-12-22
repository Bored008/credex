# Build Log — LLMLeaks

> **Assignment**: Meterline Round 1 Web Development Intern Take-Home (LLM Cost Optimizer)
> **Timeline**: `2026-12-22` → `2026-12-27 23:59 IST`

## Day 1 — `2026-12-22` (Foundation, Math Engine & Working MVP Slice)
- **What shipped**:
  - Initialized git repository on `main` with Next.js App Router, strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Tailwind CSS v4, Zod, Vitest, ESLint, and GitHub Actions CI (`.github/workflows/ci.yml`).
  - Codified the 6-provider pricing catalog (`src/data/models.ts`: OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, Groq) and quality tier benchmarks (`src/data/benchmarks.ts`).
  - Implemented shared Zod schemas (`src/lib/schema.ts`), pure deterministic 5-lever cost engine (`src/lib/cost-engine.ts`), and LLM intake validator (`src/lib/intake-validator.ts`).
  - Added 13 Vitest unit tests across `cost-engine.test.ts` (9) and `intake-validator.test.ts` (4).
  - Built env-var-driven backend adapters (`db.ts`, `spend-cap.ts`, `rate-limit.ts`, `email.ts`) with safe local in-memory fallbacks and SQL schema (`db/schema.sql`).
  - Built `POST /api/parse-workload` (server-only, 2,000-char cap, 8s timeout, `ENABLE_AI_INTAKE=false` fallback) and `POST /api/reports` (PII-isolated storage + optional Resend email).
  - Built the UI (`IntakeBox`, `WorkloadForm` with `localStorage` persistence, `ResultsView` with honest `>$1,000/mo` and `<$50/mo` CTAs, zero-dep accessible SVG `LeverWaterfallChart`, `SaveReportModal`) and shareable routes (`/r/[slug]` + dynamic `next/og` card).
  - Started accurate Day 1 docs: `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `PROMPTS.md`, `TESTS.md`, `ARCHITECTURE.md`, `LANDING_COPY.md`, `README.md`, and empty template `CUSTOMER_CONVERSATIONS.md`.
- **Verification**:
  - `npm run lint`, `npm run type-check`, `npm test` (13/13), and `npm run build` executed and verified locally.
- **Next steps (Day 2–6)**:
  - Spot-check live official pricing pages for exact revision IDs flagged in `PRICING_SOURCES.md`.
  - Wire real Postgres (Supabase/Neon), Upstash Redis, Resend, and Vercel deployment.
  - Send outreach and conduct **3 real customer conversations** (record honestly in `CUSTOMER_CONVERSATIONS.md`).
  - Complete `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `RETRO.md`, Lighthouse mobile audit, screenshots, and demo video.
