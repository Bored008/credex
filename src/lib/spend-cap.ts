import { runDbQuery } from "@/lib/db";

const DEFAULT_DAILY_CAP_USD = 4.5;
const ESTIMATE_PER_REQUEST_USD = 0.005;

// In-memory UTC daily counter fallback when DATABASE_URL is unset
const globalForSpend = globalThis as typeof globalThis & {
  __llmleaksMemoryUsage?: Map<string, { reservedUsd: number; spentUsd: number; requestCount: number }>;
};
const memoryUsage =
  globalForSpend.__llmleaksMemoryUsage ??
  (globalForSpend.__llmleaksMemoryUsage = new Map<
    string,
    { reservedUsd: number; spentUsd: number; requestCount: number }
  >());

function utcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDailySpendCapUsd(): number {
  const raw = Number(process.env.LLM_DAILY_SPEND_CAP_USD);
  if (Number.isFinite(raw) && raw > 0) return raw;
  return DEFAULT_DAILY_CAP_USD;
}

export interface SpendReservation {
  allowed: boolean;
  dateUtc: string;
  capUsd: number;
  estimatedUsd: number;
  mode: "postgres" | "memory";
}

/**
 * Atomically reserve budget in `llm_usage_daily` before invoking an LLM provider.
 */
export async function reserveDailyLlmBudget(
  estimatedUsd: number = ESTIMATE_PER_REQUEST_USD,
): Promise<SpendReservation> {
  const dateUtc = utcDateKey();
  const capUsd = getDailySpendCapUsd();

  const dbResult = await runDbQuery<{ date_utc: string }>(
    `INSERT INTO llm_usage_daily (date_utc, reserved_usd, spent_usd, request_count, updated_at)
     VALUES ($1::date, 0, 0, 0, NOW())
     ON CONFLICT (date_utc) DO NOTHING`,
    [dateUtc],
  );

  if (dbResult !== null) {
    const update = await runDbQuery<{ reserved_usd: string; spent_usd: string }>(
      `UPDATE llm_usage_daily
       SET reserved_usd = reserved_usd + $2,
           request_count = request_count + 1,
           updated_at = NOW()
       WHERE date_utc = $1::date
         AND (spent_usd + reserved_usd + $2) <= $3
       RETURNING reserved_usd, spent_usd`,
      [dateUtc, estimatedUsd, capUsd],
    );
    return {
      allowed: Boolean(update && update.rows.length > 0),
      dateUtc,
      capUsd,
      estimatedUsd,
      mode: "postgres",
    };
  }

  // In-memory fallback
  const entry = memoryUsage.get(dateUtc) ?? {
    reservedUsd: 0,
    spentUsd: 0,
    requestCount: 0,
  };
  if (entry.spentUsd + entry.reservedUsd + estimatedUsd > capUsd) {
    return { allowed: false, dateUtc, capUsd, estimatedUsd, mode: "memory" };
  }
  entry.reservedUsd += estimatedUsd;
  entry.requestCount += 1;
  memoryUsage.set(dateUtc, entry);
  return { allowed: true, dateUtc, capUsd, estimatedUsd, mode: "memory" };
}

/**
 * Reconcile a reservation with actual (or zero on failure) USD spend.
 */
export async function settleDailyLlmBudget(
  reservation: SpendReservation,
  actualUsd: number,
): Promise<void> {
  const safeActual = Math.max(0, actualUsd);

  if (reservation.mode === "postgres") {
    await runDbQuery(
      `UPDATE llm_usage_daily
       SET reserved_usd = GREATEST(0, reserved_usd - $2),
           spent_usd = spent_usd + $3,
           updated_at = NOW()
       WHERE date_utc = $1::date`,
      [reservation.dateUtc, reservation.estimatedUsd, safeActual],
    );
    return;
  }

  const entry = memoryUsage.get(reservation.dateUtc);
  if (!entry) return;
  entry.reservedUsd = Math.max(0, entry.reservedUsd - reservation.estimatedUsd);
  entry.spentUsd += safeActual;
}
