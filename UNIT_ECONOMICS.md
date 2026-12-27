# Unit Economics — LLMLeaks for Meterline

> All dollar figures below are rough planning assumptions clearly labeled for modeling, not historical Meterline financials.

## Value of a Converted Customer (LTV)
Assume Meterline sells committed-use LLM capacity (20% off list) plus routing to mid-market teams with an average **current** API spend of **$12,000/month**.
- **Contract size after optimization & 20% discount:** If LLMLeaks helps a team trim 25% via downgrade/caching/batching first, their remaining bill is **$9,000/month**, and Meterline captures **$7,200/month** net spend (**$86,400/year**).
- **Gross margin assumption:** **22%** blended (12%–15% wholesale capacity arbitrage spread + higher margin on routing gateway value).
- **Annual gross profit per customer:** `$86,400 × 22% = $19,008/year`.
- **Average retention:** **24 months** (85% annual logo retention, typical for infra/gateway tools once wired into production).
- **Gross-profit LTV:** `$19,008 × 2 = ~$38,016` per customer.

## Customer Acquisition Cost (CAC) by GTM Channel
Direct variable infra cost per report is tiny: LLM intake (`~$0.0008/call` on a small model, hard-capped at `$4.50/day`), Postgres/Upstash/Resend free tiers initially (`~$0.002/report`). Almost all CAC is founder/content time and sales time.

| Channel | Assumed Time / Direct Cost | Customers Acquired (est.) | Blended CAC per Customer |
| :--- | :--- | :---: | :---: |
| Organic founder DMs / community teardowns | ~15 hrs founder time (`$750`) + `$50` infra | 1 | `~$800` |
| `Show HN` / newsletter / SEO content | ~30 hrs writing/building (`$1,500`) + `$100` infra | 2 | `~$800` |
| Sales-assisted `/r/[slug]` audit loop | ~10 hrs AE/SE time per close (`$1,200`) | 1 | `~$1,200` |
| Paid search / sponsored newsletters *(later)* | `$5` CPC → `$35` per report → `$250` per lead → `$1,250` per SQL | 1 (at 20% close) | `~$6,250` |

With **$38k LTV**, even paid acquisition yields **~6:1 LTV:CAC**—and organic/sales-loop channels are vastly better.

## Required Funnel Conversion Rates (Profitability Check)
Using the realistic organic + content baseline (**$100/report** effective spend? No—even if we later pay **$20 per completed report** on paid channels):
- **Report → Email saved (lead):** `15%`
- **Lead → Qualified call booked** *(mostly from `>$1,000/mo` savings band)*: `20%`
- **Call booked → Paying customer:** `20%`
- **End-to-end (report → customer):** `0.15 × 0.20 × 0.20 = 0.6%` (`~167 reports` per customer).

At **`$20/report`**, paid CAC = `167 × $20 = $3,340`. Against **`$38,016` LTV**, LTV:CAC is **11.4:1**, and gross-profit payback is **`$3,340 / ($19,008 / 12) ≈ 2.1 months`**. Even at **$50/report** paid cost, payback stays under **5.3 months**—well inside standard SaaS thresholds (`<12 months`).

## What Must Be True to Drive $1M ARR in 18 Months
Note the distinction between **pass-through API ARR** and **gross profit**. Assuming Meterline reports **$86,400/year** net revenue per customer:
- **Customers needed:** `$1,000,000 / $86,400 ≈ 12 paying customers` (conservative buffer: **15 customers** to cover 10%–15% churn/ramp).
- **At 0.6% report → customer conversion:** `15 / 0.006 = 2,500 completed reports` over 18 months (**~140 reports/month**, ~5/day).
- **If measuring $1M in *gross profit* instead of revenue:** `53 customers` → `~8,830 completed reports` (**~490/month**, ~16/day).

**Three key assumptions that must hold:**
1. At least **30% of reports** belong to teams spending `>$5k/month` (not hobbyists).
2. The cost engine remains trustworthy enough that **≥20% of qualified leads actually book a call** instead of bouncing to self-serve.
3. The sales team converts **≥1 in 5 calls** via Meterline's 20% committed discount + routing SLA.
