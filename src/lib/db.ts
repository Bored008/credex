import { Pool } from "pg";
import { randomBytes } from "node:crypto";
import {
  PublicReportSchema,
  type LeadPayload,
  type PublicReport,
  type WorkloadLine,
} from "@/lib/schema";
import { calculateAuditCost } from "@/lib/cost-engine";

let pool: Pool | null = null;

function getPool(): Pool | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: url,
      max: 5,
      idleTimeoutMillis: 15_000,
    });
  }
  return pool;
}

// Local dev / demo fallback store when DATABASE_URL is not configured.
// Stored on globalThis so Next.js dev HMR / route bundles share the same store.
const globalForDb = globalThis as typeof globalThis & {
  __llmleaksMemoryReports?: Map<string, PublicReport>;
  __llmleaksMemoryLeads?: Array<LeadPayload & { reportSlug: string; createdAt: string }>;
};
const memoryReports =
  globalForDb.__llmleaksMemoryReports ??
  (globalForDb.__llmleaksMemoryReports = new Map<string, PublicReport>());
const memoryLeads =
  globalForDb.__llmleaksMemoryLeads ??
  (globalForDb.__llmleaksMemoryLeads = []);

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function generateReportSlug(): string {
  return randomBytes(6).toString("base64url");
}

export async function saveReport(params: {
  workloads: WorkloadLine[];
  lead?: LeadPayload;
}): Promise<{
  slug: string;
  createdAt: string;
  persistenceMode: "postgres" | "memory";
}> {
  const slug = generateReportSlug();
  const createdAt = new Date().toISOString();
  const audit = calculateAuditCost(params.workloads);
  const pg = getPool();

  if (pg) {
    const client = await pg.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `INSERT INTO reports (
          slug, created_at, schema_version, payload_json,
          baseline_monthly_usd, optimized_self_serve_monthly_usd,
          meterline_monthly_usd, annual_savings_usd, top_lever
        ) VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9)`,
        [
          slug,
          createdAt,
          1,
          JSON.stringify({ workloads: params.workloads }),
          audit.c0BaselineMonthlyUsd,
          audit.c4SelfServeMonthlyUsd,
          audit.c5MeterlineMonthlyUsd,
          audit.totalSavingsAnnualUsd,
          audit.topLever.shortLabel,
        ],
      );

      if (params.lead) {
        await client.query(
          `INSERT INTO leads (report_slug, created_at, email, company, role, spend_band)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            slug,
            createdAt,
            params.lead.email,
            params.lead.company || null,
            params.lead.role || null,
            params.lead.spendBand || null,
          ],
        );
      }

      await client.query("COMMIT");
      return { slug, createdAt, persistenceMode: "postgres" };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  // In-memory fallback for unconfigured local/demo environments
  memoryReports.set(slug, {
    slug,
    createdAt,
    workloads: params.workloads,
  });
  if (params.lead) {
    memoryLeads.push({ ...params.lead, reportSlug: slug, createdAt });
  }
  return { slug, createdAt, persistenceMode: "memory" };
}

/**
 * Fetch a public PII-free report by slug.
 * Intentionally queries ONLY the `reports` table — never `leads`.
 */
export async function getPublicReportBySlug(
  slug: string,
): Promise<PublicReport | null> {
  if (!/^[A-Za-z0-9_-]{6,32}$/.test(slug)) {
    return null;
  }

  const pg = getPool();
  if (pg) {
    const res = await pg.query<{
      slug: string;
      created_at: Date | string;
      payload_json: { workloads?: unknown };
    }>(
      `SELECT slug, created_at, payload_json
       FROM reports
       WHERE slug = $1
       LIMIT 1`,
      [slug],
    );
    const row = res.rows[0];
    if (!row) return null;

    const parsed = PublicReportSchema.safeParse({
      slug: row.slug,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
      workloads: row.payload_json?.workloads,
    });
    return parsed.success ? parsed.data : null;
  }

  return memoryReports.get(slug) ?? null;
}

export async function runDbQuery<T = Record<string, unknown>>(
  text: string,
  values?: unknown[],
): Promise<{ rows: T[] } | null> {
  const pg = getPool();
  if (!pg) return null;
  const result = await pg.query(text, values);
  return { rows: result.rows as T[] };
}
