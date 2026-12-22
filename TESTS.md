# Tests — LLMLeaks

Run all automated checks locally:

```bash
npm run lint
npm run type-check
npm test
npm run build
```

## Unit Test Suites (Vitest)

### 1. `src/lib/cost-engine.test.ts` (9 tests)
1. Exact baseline `C0` calculation for standard published pricing.
2. Long-context pricing cliffs (`OpenAI >272K` input tokens, `Anthropic Haiku 5.5 >100K` input tokens).
3. Full 5-lever penny reconciliation invariant (`C0 - (S1+S2+S3+S4+S5) === C5` within `1e-9`).
4. Safety floor enforcement: `agentic` tasks cannot downgrade or route below Tier 2 even with `cheapest` selected.
5. Prompt cache TTL cadence decay: low traffic (`<12 req/hr` for a 5-min TTL) decays effective hit rate to `0%`.
6. Minimum prefix token gate (`minCacheTokens`) and invariant that output tokens are never discounted by prompt caching.
7. DeepSeek off-peak modeling (50% off-peak instead of a fake Batch API) stacked with automatic prefix cache.
8. OpenAI non-stacking cache vs batch rule (`min(cache, batch)`).
9. Honest spend-tier CTA classification (`>$1,000/mo` → `meterline_high`, `<$50/mo` → `lean_stack`).

### 2. `src/lib/intake-validator.test.ts` (4 tests)
1. Accepts valid structured JSON and preserves `inferredFields[]`.
2. Strips markdown JSON code fences before validating.
3. Rejects malformed JSON cleanly without throwing.
4. Rejects unknown `modelId` and out-of-range numbers (`requestsPerMonth < 1`, `cacheHitRate > 1`).

**Total automated tests**: 13 passing (Day 1 baseline).
