-- LLMLeaks Postgres schema (Supabase or Neon compatible)
-- Tables are intentionally isolated so public share routes (/r/[slug])
-- never query or leak lead email/company data.

CREATE TABLE IF NOT EXISTS reports (
  slug TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  schema_version INTEGER NOT NULL DEFAULT 1,
  -- PII-free workload inputs and computed savings summary
  payload_json JSONB NOT NULL,
  baseline_monthly_usd NUMERIC(14, 4) NOT NULL,
  optimized_self_serve_monthly_usd NUMERIC(14, 4) NOT NULL,
  meterline_monthly_usd NUMERIC(14, 4) NOT NULL,
  annual_savings_usd NUMERIC(14, 4) NOT NULL,
  top_lever TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS leads (
  id BIGSERIAL PRIMARY KEY,
  report_slug TEXT NOT NULL REFERENCES reports(slug) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  email TEXT NOT NULL,
  company TEXT,
  role TEXT,
  spend_band TEXT
);

CREATE INDEX IF NOT EXISTS idx_leads_report_slug ON leads(report_slug);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at DESC);

CREATE TABLE IF NOT EXISTS llm_usage_daily (
  date_utc DATE PRIMARY KEY,
  reserved_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  spent_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  request_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
