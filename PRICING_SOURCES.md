# Pricing Sources — LLMLeaks

> **Snapshot Date**: `2026-12-22`
> All prices are USD per 1,000,000 tokens and are codified in [`src/data/models.ts`](src/data/models.ts).

| Provider | Model | Tier | Input / Output (per 1M) | Min Cache Tokens | Cache Read / Write | Batch / Off-Peak | Stacks Cache + Batch? | Official Source URL | Notes / Caveats |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **OpenAI** | GPT-6.3 Astra | 3 | `$10.00 / $50.00` | 1,024 | `0.10× / 1.25×` (30m TTL) | 50% off (24h SLA) | **No** | https://openai.com/api/pricing/ | Long-context cliff `>272K` input (`$20 / $75`). Spot-check exact live revision (`$8–$10 / $40–$50` band). |
| **OpenAI** | GPT-6.2 Sol | 2 | `$2.00 / $10.00` | 1,024 | `0.075× / 1.25×` (30m TTL) | 50% off (24h SLA) | **No** | https://openai.com/api/pricing/ | Cached read midpoint of `$0.10–$0.20 / 1M`. Long-context cliff `>272K` (`$4 / $15`). |
| **OpenAI** | GPT-6 Terra | 2 | `$1.00 / $5.00` | 1,024 | `0.05× / 1.25×` (30m TTL) | 50% off (24h SLA) | **No** | https://openai.com/api/pricing/ | Cached read `$0.05 / 1M`. Long-context cliff `>272K` (`$2 / $7.50`). |
| **OpenAI** | GPT-6 Luna | 1 | `$0.10 / $0.50` | 1,024 | `0.10× / 1.25×` (30m TTL) | 50% off (24h SLA) | **No** | https://openai.com/api/pricing/ | Cached read `$0.01 / 1M`. Long-context cliff `>272K` (`$0.20 / $0.75`). |
| **Anthropic** | Claude Fable 5.2 | 3 | `$8.00 / $40.00` | 4,096 | `0.10× / 1.25×` (5m TTL) | 50% off in/out/cache | **Yes** (65% hit factor) | https://platform.claude.com/docs/pricing | Best-effort batch cache hit rate published as 30%–98%; modeled conservatively at 65%. |
| **Anthropic** | Claude Opus 5.6 | 3 | `$4.00 / $20.00` | 2,048 | `0.10× / 1.25×` (5m TTL) | 50% off in/out/cache | **Yes** (65% hit factor) | https://platform.claude.com/docs/pricing | 5-min default TTL requires `≥12 req/hr` to stay warm. |
| **Anthropic** | Claude Sonnet 5.6 | 2 | `$2.00 / $10.00` | 1,024 | `0.10× / 1.25×` (5m TTL) | 50% off in/out/cache | **Yes** (65% hit factor) | https://platform.claude.com/docs/pricing | Primary Tier 2 workhorse model. |
| **Anthropic** | Claude Haiku 5.5 | 1 | `$0.10 / $0.50` | 512 | `0.10× / 1.25×` (5m TTL) | 50% off in/out/cache | **Yes** (65% hit factor) | https://platform.claude.com/docs/pricing | Sharp `>100K` input context cliff (`$0.50 / $2.50`). |
| **Google Gemini** | Gemini 4 Carbon | 3 | `$4.00 / $20.00` | 2,048 | `0.10× / 1.00×` (60m TTL) | 50% off (24h SLA) | **Yes** | https://ai.google.dev/pricing | Gemini 4 write surcharge (`1.25×`) takes effect `2027-01-12`. |
| **Google Gemini** | Gemini 4 Neon | 3 | `$3.00 / $15.00` | 2,048 | `0.10× / 1.00×` (60m TTL) | 50% off (24h SLA) | **Yes** | https://ai.google.dev/pricing | Global endpoint pricing. Write surcharge eff. `2027-01-12`. |
| **Google Gemini** | Gemini 4 Hydrogen | 2 | `$1.50 / $7.50` | 1,024 | `0.10× / 1.00×` (60m TTL) | 50% off (24h SLA) | **Yes** | https://ai.google.dev/pricing | Spot-check live cached rate (`0.05×–0.15×` range). |
| **Google Gemini** | Gemini 3.8 Flash | 2 | `$0.75 / $3.75` | 1,024 | `0.10× / 1.00×` (60m TTL) | 50% off (24h SLA) | **Yes** | https://ai.google.dev/pricing | Scheduled increase to `$1.50 / $7.50` on `2027-01-01`. |
| **Google Gemini** | Gemini 3.1 Flash-Lite | 1 | `$0.25 / $1.50` | 1,024 | `0.10× / 1.00×` (60m TTL) | 50% off (24h SLA) | **Yes** | https://ai.google.dev/pricing | Gemini 3+ supports batch + cache stacking. |
| **Mistral AI** | Magistral Medium | 2 | `$2.00 / $5.00` | 1,024 | `0.10× / 1.00×` (30m TTL) | 50% off all tokens | **Yes** | https://docs.mistral.ai/inference/pricing/ | Uses `prompt_cache_key`. |
| **Mistral AI** | Mistral Large 4 | 2 | `$0.70 / $2.10` | 1,024 | `0.10× / 1.00×` (30m TTL) | 50% off all tokens | **Yes** | https://docs.mistral.ai/inference/pricing/ | Spot-check live Mistral Large 4 revision pricing. |
| **Mistral AI** | Codestral | 2 | `$0.30 / $0.90` | 1,024 | `0.10× / 1.00×` (30m TTL) | 50% off all tokens | **Yes** | https://docs.mistral.ai/inference/pricing/ | Code-focused mid tier. |
| **Mistral AI** | Mistral Small 4 | 1 | `$0.15 / $0.60` | 1,024 | `0.10× / 1.00×` (30m TTL) | 50% off all tokens | **Yes** | https://docs.mistral.ai/inference/pricing/ | General low-cost model. |
| **Mistral AI** | Ministral 3 | 1 | `$0.10 / $0.10` | 1,024 | `0.10× / 1.00×` (30m TTL) | 50% off all tokens | **Yes** | https://docs.mistral.ai/inference/pricing/ | Entry extraction/classification tier (`$0.10–$0.20` band). |
| **DeepSeek** | DeepSeek V4 Pro | 2 | `$1.32 / $3.96` (peak) | 64 | `0.033× / 1.00×` (120m TTL) | **No Batch API**; Off-peak 50% (`$0.66 / $1.98`) | **Yes** (off-peak × cache) | https://api-docs.deepseek.com | DeepSeek catalog has only 2 models (documented honestly). |
| **DeepSeek** | DeepSeek Flash | 1 | `$0.30 / $1.20` (peak) | 64 | `0.02× / 1.00×` (120m TTL) | **No Batch API**; Off-peak 50% (`$0.15 / $0.60`) | **Yes** (off-peak × cache) | https://api-docs.deepseek.com | Off-peak applies nights, weekends, and CN holidays. |
| **Groq** | Qwen 3.8 27B | 2 | `$0.80 / $4.00` | 1,024 | `1.00× / 1.00×` (no cache) | 50% off (24h–7d) | **No** | https://groq.com/pricing | Open-weight hosting. |
| **Groq** | GPT-OSS 120B | 2 | `$0.15 / $0.60` | 1,024 | `0.50× / 1.00×` (120m TTL) | 50% off (24h–7d) | **No** | https://groq.com/pricing | Auto cache 50% off input. |
| **Groq** | GPT-OSS 20B | 1 | `$0.075 / $0.30` | 1,024 | `0.50× / 1.00×` (120m TTL) | 50% off (24h–7d) | **No** | https://groq.com/pricing | Auto cache 50% off input. |

## Verification Status (Snapshot — `2026-12-22`)
- Catalog frozen from the approved plan snapshot (`2026-12-22`); all verified pricing rows above remain unchanged.
- **Not yet verified via live browser check**: exact revision IDs and cached-read bands for `GPT-6.3/6.2 Astra`, `GPT-6.2/6.1 Sol` cached read, `Mistral Large 4`, and `Gemini 4 Hydrogen` cached read have not been manually inspected in a browser against the live provider pricing pages yet. Treat those four entries as snapshot values pending live confirmation.
