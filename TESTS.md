# Tests — LLMLeaks

Run all automated checks locally:

```bash
npm run lint
npm run type-check
npm test
npm run build
```

All tests below were verified directly against the test files in `src/`.

## Unit & Route Test Suites (Vitest — 21 tests across 3 files)

### 1. `src/lib/cost-engine.test.ts` (9 tests)
1. **Exact baseline `C0` calculation**: Verifies standard published input/output pricing for `openai/gpt-6.2-sol`.
2. **Long-context pricing cliffs**: Verifies cliff thresholds for OpenAI (`>272K` input tokens) and Anthropic Haiku 5.5 (`>100K` input tokens).
3. **Full 5-lever penny reconciliation**: Verifies `C0 - (S1+S2+S3+S4+S5) === C5` within `1e-9` and `C5 === 0.8 * C4` across `DEFAULT_STARTUP_WORKLOADS`.
4. **Safety floor enforcement**: Verifies `agentic` tasks cannot downgrade or route below Tier 2 even when `cheapest` is selected.
5. **Prompt cache TTL cadence decay**: Verifies low traffic (`2,000 req/mo` on a 5-min TTL) decays effective hit rate to `0%`, while `50,000 req/mo` stays warm.
6. **Minimum prefix token gate & output-token invariant**: Verifies `cachedPrefixTokens < minCacheTokens` yields `$0` cache savings and output tokens are never discounted by prompt caching.
7. **DeepSeek off-peak modeling**: Verifies DeepSeek uses `off-peak` mode (50% discount) stacked with automatic prefix cache, maintaining penny reconciliation.
8. **OpenAI non-stacking rule**: Verifies OpenAI applies `min(cache, batch)` instead of stacking both discounts.
9. **Honest savings-tier CTA classification**: Verifies `spendTierCta` keys on `totalSavingsMonthlyUsd` (`>$1,000/mo` → `meterline_high`, `<$50/mo` → `lean_stack`), including high-baseline-spend workloads with low savings (`lean_stack`) or moderate savings (`standard`).

### 2. `src/lib/intake-validator.test.ts` (5 tests)
1. **Valid structured JSON**: Accepts valid payloads and preserves `inferredFields[]`.
2. **Markdown fence stripping**: Strips ```` ```json ... ``` ```` code fences before parsing and validating.
3. **Malformed JSON rejection**: Returns a clean error message without throwing on invalid JSON.
4. **Catalog & range enforcement**: Rejects unknown `modelId` (`fake/gpt-99-turbo`) and out-of-range numbers (`requestsPerMonth: -500`, `cacheHitRate: 1.5`).
5. **Cross-field prefix check**: Rejects `cachedPrefixTokens` greater than `avgInputTokens` via schema refinement.

### 3. `src/app/api/routes.test.ts` (7 tests)
1. **`POST /api/parse-workload` feature-flag fallback**: Returns HTTP `503` with `fallback: true` when `ENABLE_AI_INTAKE=false`.
2. **`POST /api/parse-workload` missing-key fallback**: Returns HTTP `503` with `fallback: true` when enabled without provider API keys.
3. **`POST /api/parse-workload` request validation**: Returns HTTP `400` on invalid JSON and on input text exceeding 2,000 characters.
4. **`POST /api/parse-workload` upstream error & timeout handling**: Returns HTTP `502` on upstream `500` responses and HTTP `504` on `AbortError` timeouts.
5. **`POST /api/parse-workload` LLM output validation**: Returns HTTP `422` on malformed LLM JSON and HTTP `200` with `workloads` and `inferredFields` on valid JSON.
6. **`POST /api/reports` PII isolation & origin check**: Returns HTTP `201`, strips `email`, `company`, and `spendBand` from `getPublicReportBySlug`, and rejects non-HTTP `origin` headers (`javascript:...`).
7. **`sendReportLinkEmail` escaping & URL sanitization**: Escapes HTML entities in email content and neutralizes non-HTTP report URLs (`href="#"`).

**Total automated tests**: 21 tests across 3 files.
