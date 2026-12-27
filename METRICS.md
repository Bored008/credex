# Product & Growth Metrics — LLMLeaks

## North Star Metric
**Monthly Qualified High-Savings Reports Shared or Saved (MRQ-HS)** — unique workload reports with **`≥$1,000/month` in verified modeled savings** where the user either **saved via email** or **copied/shared the `/r/[slug]` URL**.

**Why not DAU?** Teams only audit their LLM bill a few times a year (after a surprise invoice, before a renewal, or during quarterly planning). Measuring daily active users rewards the wrong behavior (spamming users to revisit a calculator). MRQ-HS measures whether LLMLeaks actually delivers trustworthy, actionable insight to the exact buyers Meterline sells to.

## 3 Input Metrics That Drive the North Star
1. **Workload Completion Rate** (`results_viewed / landing_visits`): Measures whether visitors understand the input form or plain-English AI intake without dropping off. Target: **≥35%**.
2. **Post-Result Trust & Action Rate** (`(email_saved + share_copied) / results_viewed`): Measures whether the deterministic breakdown, citations, and waterfall chart earn enough trust that an engineer saves or forwards it to their CTO/CFO. Target: **≥18%** overall (**≥25%** for `>$1,000/mo` reports).
3. **High-Savings Qualification Rate** (`reports_with_savings_over_1k / results_viewed`): Measures GTM targeting quality—are we reaching real teams spending thousands per month, or only student/hobbyist projects? Target: **≥25%**.

## What to Instrument First
Keep initial analytics lightweight and privacy-first (no invasive session replay):
1. `intake_submitted` (`source: "ai" | "manual"`, `success: boolean`, `fallback_reason?`)
2. `results_viewed` (`line_count`, `current_monthly_band`, `savings_band`, `is_already_lean`)
3. `report_saved` (`has_company: boolean`, `spend_band`, `savings_band`, `cta_shown`)
4. `share_url_copied` and `share_page_viewed` (with `referrer_domain`, zero PII)
5. `meterline_cta_clicked` (`savings_band`)

Log these five server/client events into PostHog free tier (or a simple Postgres `events` table) plus the existing `llm_usage_daily` table for intake unit cost.

## What Number Would Make Me Change Direction
- **If `results_viewed` completion drops below 20% after 200 visitors:** The input form feels too tedious or intimidating → simplify to a 2-field quick estimate (current monthly spend + primary model) before expanding details.
- **If `share_copied + email_saved` is below 8% despite `results_viewed ≥35%`:** Users don't trust the savings numbers or feel the output looks promotional → expose editable assumptions directly beside each lever and add a live spot-check prompt comparison.
- **If `reports_with_savings_over_1k` stays below 10% across 300+ reports:** Our distribution channels are pulling hobbyists instead of Series A–B engineering leads → shift away from generic social posts toward direct invoice teardowns and CFO/VP-Eng communities.
