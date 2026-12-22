# Landing Copy — LLMLeaks

## Hero
- **Headline (7 words, ≤10w)**: `Find where your LLM bill leaks.`
- **Subhead (22 words, ≤25w)**: `Audit your API workloads across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq using real cache minimums, context cliffs, and honest stacking rules.`
- **Primary CTA**: `Save & Share Report`
- **High-Spend CTA (`>$1,000/mo`)**: `Get this audit + Meterline quote`
- **Lean-Stack State (`<$50/mo`)**: `Honest check: your bill is already under $50/month. You do not need a committed-capacity contract or complex routing infrastructure right now.`

## Social Proof
> *Placeholder — intentionally not populated with fabricated quotes or metrics. Add real testimonials only after collecting permission from live users / interviews.*

## FAQs (5)
1. **How do you avoid double-counting savings?** — Every lever runs sequentially (`C0 → C1 → C2 → C3 → C4 → C5`). Sum of all savings equals `C0 - C5` within `1e-9`.
2. **Why does caching sometimes show $0 savings?** — Shared prefix must meet the model's `minCacheTokens` (512–4,096) and traffic must keep the TTL warm. Output tokens are never discounted.
3. **Do you pretend DeepSeek has a Batch API?** — No. We model DeepSeek's 50% off-peak pricing stacked with automatic prefix caching.
4. **What happens if I spend under $50/month?** — We explicitly tell you to skip routing infra and committed contracts until spend grows past `$500–$1,000/mo`.
5. **Are shareable `/r/[slug]` links safe to post publicly?** — Yes. Report payloads and lead contact details live in separate database tables; public routes never query `leads`.
