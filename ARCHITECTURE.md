# Architecture — LLMLeaks

## System Flow

```mermaid
flowchart LR
    U[Visitor] --> UI[Next.js App Router UI<br/>WorkloadForm + localStorage v1]
    UI -->|Plain English| API_PARSE[POST /api/parse-workload]
    API_PARSE --> RL[Upstash Redis<br/>Per-IP Rate Limit]
    API_PARSE --> CAP[Postgres llm_usage_daily<br/>Atomic $4.50/day UTC Cap]
    CAP --> LLM[Server-side Fast LLM<br/>8s timeout, <=800 tokens]
    LLM --> ZOD[Zod Validator<br/>+ inferredFields gate]
    ZOD -->|Review / Edit| UI
    API_PARSE -->|Fallback on error/off| UI

    UI --> ENGINE[Pure TS Cost Engine<br/>src/lib/cost-engine.ts]
    ENGINE --> RESULTS[ResultsView +<br/>Accessible SVG Waterfall]

    RESULTS -->|Optional Lead Capture| API_SAVE[POST /api/reports]
    API_SAVE --> DB[(Postgres: reports & leads<br/>Isolated tables)]
    API_SAVE --> EMAIL[Resend Email<br/>Report Link]

    DB -->|Query ONLY reports table| SHARE[GET /r/slug<br/>PII-Free + next/og Card]
```

## Module Boundaries
- **Pure Domain (`src/data/`, `src/lib/schema.ts`, `src/lib/cost-engine.ts`, `src/lib/intake-validator.ts`)**: Zero React, zero network, zero database coupling. Single shared Zod schema validates form persistence, API requests, DB JSON, and LLM output.
- **Boundary Adapters (`src/lib/db.ts`, `src/lib/spend-cap.ts`, `src/lib/rate-limit.ts`, `src/lib/email.ts`)**: Driven strictly by environment variables (`DATABASE_URL`, `UPSTASH_REDIS_REST_*`, `RESEND_API_KEY`). Gracefully fall back to safe local in-memory mode when unset.
- **API Routes (`src/app/api/`)**: Server-only secret access, input validation, rate limiting, and atomic daily budget reservation.
- **UI & Share Routes (`src/app/`, `src/components/`)**: Client-side instant recalculation; server-rendered public share pages (`/r/[slug]`) with dynamic OpenGraph PNG generation (`/r/[slug]/opengraph-image.tsx`).

## Data Isolation (`db/schema.sql`)
- `reports`: public-readable via unguessable base64url `slug`. Contains **zero** email, company, or role fields.
- `leads`: private table referencing `reports(slug)`. Never queried by `/r/[slug]` or `/r/[slug]/opengraph-image.tsx`.
- `llm_usage_daily`: atomic conditional `UPDATE` prevents concurrent requests from exceeding the daily UTC spend cap.

## Scaling to 10k Audits / Day
- Cost calculation runs **100% client-side** in pure TypeScript — zero server compute scales with calculator edits.
- Add CDN/edge caching (`Cache-Control: public, s-maxage=3600`) on immutable `/r/[slug]` pages and OG images.
- Move Postgres behind PgBouncer/Supabase pooler (already configured with low `max: 5` pool size).
- Keep Upstash Redis sliding-window rate limiting and atomic `llm_usage_daily` caps in place to bound worst-case LLM intake spend at `<= $4.50/day`.
