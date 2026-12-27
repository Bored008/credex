# Go-To-Market Strategy — LLMLeaks

## Target User
**VP of Engineering, Head of AI, or technical CTO at a Series A–B SaaS or vertical AI company (15–120 employees)** spending **$5,000–$50,000/month** on LLM APIs. They already shipped AI features into production on a single frontier model, now have paying customers, and do not yet have a dedicated ML infra team optimizing token spend.

## The Trigger Moment
They just opened last month's OpenAI or Anthropic invoice after a usage spike, a finance review, or a board deck prep—and saw AI COGS compressing gross margin below 65%. That night they search `"reduce OpenAI API bill"`, `"LLM cost calculator"`, or `"prompt caching vs batch API savings"`.

## Where They Spend Time Online
- **Hacker News** (`Show HN` and threads on AI unit economics / inference pricing)
- **Newsletters**: *The Pragmatic Engineer*, *Latent Space*, *Ben's Bites*, *Console.dev*
- **Communities & Discords**: Latent Space Discord, LangChain/LlamaIndex Discords, `r/LocalLLaMA`, `r/SaaS`, `r/ExperiencedDevs`
- **X (Twitter)**: Engineering-leader lists following founders, FinOps engineers, and AI infra builders who share billing screenshots and architecture teardowns

## First 100 Users in 30 Days ($0 Paid Budget)
1. **Days 1–5 — Founder-to-founder seeding (20 users):** Send 25 personalized DMs/emails to founders and engineering leads in my network and startup communities asking them to run their real numbers through LLMLeaks and reply with one number that felt off.
2. **Days 6–12 — `Show HN` + build-in-public teardown (45 users):** Publish a transparent post analyzing a realistic multi-line SaaS workload (support bot + nightly ticket tagger), showing why naive caching math double-counts savings alongside model downgrades, with a link to a live pre-filled `/r/[slug]` report.
3. **Days 13–21 — Community drops & Reddit value posts (20 users):** Share provider-specific "gotcha" tables (e.g., Anthropic batch + cache stacking vs. OpenAI non-stacking, DeepSeek off-peak windows) in `r/ExperiencedDevs` and Latent Space Discord, linking to LLMLeaks as the interactive version.
4. **Days 22–30 — Shareable report loop & direct replies (15 users):** Reply helpfully to public X posts complaining about high OpenAI/Anthropic bills with a custom `/r/[slug]` estimate card whose Open Graph preview displays the exact annual savings figure.

## One Distribution Channel Only Meterline Could Use
**Existing customer and prospect invoice audits.** Whenever Meterline's sales team talks to a prospect or sends a quarterly business review to an existing committed-capacity customer, they generate a branded, PII-stripped `/r/[slug]` LLMLeaks link showing how much further routing and caching cut the bill on top of Meterline's 20% discount. Prospects forward that single URL to their CFO or engineering lead—turning every sales thread into an internal viral artifact that competitors selling bare API keys cannot credibly produce.

## What Good Week-1 Numbers Look Like
- **150+ completed workload calculations** (at least 1 non-default line submitted)
- **25+ saved reports** (email captured post-results; ~16% save rate)
- **10+ public `/r/[slug]` shares** clicked by a second unique IP
- **3–5 qualified discovery calls booked** from users with `>$1,000/month` modeled savings
- **≥4.0 / 5 accuracy rating** from users spot-checking their own live invoice against LLMLeaks' baseline
