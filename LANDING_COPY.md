# Landing Copy — LLMLeaks

## Hero
- **Headline (6 words, ≤10w)**: `Find where your LLM bill leaks.`
- **Subhead (22 words, ≤25w)**: `Audit your API workloads across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq using real cache minimums, context cliffs, and honest stacking rules.`
- **Primary CTA**: `Save & Share Report`
- **High-Spend CTA (`>$1,000/mo`)**: `Get this audit + Meterline quote`
- **Lean-Stack State (`<$50/mo savings`)**: `Honest check: your estimated savings are under $50/month. You do not need a committed-capacity contract or complex routing infrastructure right now.`

## Social Proof
> *Placeholder / mocked section — intentionally not populated with fabricated quotes or metrics. Add real testimonials only after collecting permission from live users / interviews.*

## FAQs (5)
1. **Is my data stored?** — Only if you click **Save & Share Report**. Unsaved audits stay in your browser session. Saved report payloads are stored in Postgres `reports`, while optional email and contact details live separately in `leads`; public `/r/[slug]` routes strip PII and never query `leads`.
2. **How accurate is this?** — Every calculation is deterministic and runs against a published pricing snapshot (`2026-12-22`, documented in `PRICING_SOURCES.md`) with real provider cache minimums, context cliffs, and stacking rules. Treat outputs as directional estimates rather than invoice guarantees, because actual cache hit rates, traffic timing, and live provider price revisions can shift your final bill.
3. **How do you avoid double-counting savings?** — Every lever runs sequentially (`C0 → C1 → C2 → C3 → C4 → C5`). Sum of all savings equals `C0 - C5` within `1e-9`.
4. **Why does caching sometimes show $0 savings?** — Shared prefix must meet the model's `minCacheTokens` (512–4,096) and traffic must keep the TTL warm. Output tokens are never discounted.
5. **Do you pretend DeepSeek has a Batch API?** — No. We model DeepSeek's 50% off-peak pricing stacked with automatic prefix caching, and for lean workloads under $50/month in savings we honestly recommend skipping routing infrastructure.
