import type { QualityTier } from "./benchmarks";

export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export interface ContextCliffRule {
  /** Input tokens per request above which long-context pricing kicks in */
  thresholdTokens: number;
  inputUsdPer1M: number;
  outputUsdPer1M: number;
  cacheReadMultiplier?: number;
  note: string;
}

export interface ModelPricing {
  id: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  qualityTier: QualityTier;
  /** Standard uncached input price in USD per 1M tokens */
  inputUsdPer1M: number;
  /** Standard output price in USD per 1M tokens */
  outputUsdPer1M: number;
  /** Minimum prefix tokens required for prompt caching to activate */
  minCacheTokens: number;
  /** Cache read price as a fraction of inputUsdPer1M (e.g. 0.1 = 90% off input) */
  cacheReadMultiplier: number;
  /** Cache write price as a fraction of inputUsdPer1M (e.g. 1.25 = 25% surcharge on write) */
  cacheWriteMultiplier: number;
  /** Default cache TTL in minutes used for low-volume hit-rate decay */
  cacheTtlMinutes: number;
  /** Whether the provider offers an async Batch API */
  supportsBatch: boolean;
  /** Batch price multiplier (e.g. 0.5 = 50% off) */
  batchMultiplier: number;
  /** Conservative effective cache hit rate under Batch API (Anthropic best-effort 30%–98%) */
  batchCacheHitFactor: number;
  /** Whether cache discounts stack multiplicatively with batch / off-peak discounts */
  stacksCacheAndBatch: boolean;
  /** Whether the provider uses off-peak pricing instead of a Batch API (DeepSeek) */
  usesOffPeakInsteadOfBatch?: boolean;
  /** Optional long-context cliff rule */
  contextCliff?: ContextCliffRule;
  /** Effective date of the verified pricing snapshot */
  effectiveDate: string;
  /** Official provider pricing documentation URL */
  sourceUrl: string;
  /** Caveats shown in the UI and PRICING_SOURCES.md */
  notes?: string;
}

export const PRICING_SNAPSHOT_DATE = "2026-12-22";

export const PROVIDER_NAMES: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral AI",
  deepseek: "DeepSeek",
  groq: "Groq",
};

/**
 * Verified 6-provider pricing catalog snapshot (2026-12-22).
 * All prices are USD per 1,000,000 tokens.
 * See PRICING_SOURCES.md for exact URLs and pending live revision checks.
 */
export const MODELS: readonly ModelPricing[] = [
  // ---------------------------------------------------------------------------
  // OpenAI — https://openai.com/api/pricing/
  // Auto cache >= 1,024 tokens; write 1.25x (30m) / 2.5x (12h); batch 50% off.
  // Cache + Batch do NOT stack. Long-context cliff > 272K input tokens.
  // ---------------------------------------------------------------------------
  {
    id: "openai/gpt-6.3-astra",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6.3 Astra",
    qualityTier: 3,
    inputUsdPer1M: 10.0,
    outputUsdPer1M: 50.0,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.25,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0,
    stacksCacheAndBatch: false,
    contextCliff: {
      thresholdTokens: 272_000,
      inputUsdPer1M: 20.0,
      outputUsdPer1M: 75.0,
      note: "OpenAI long-context cliff applies above 272K input tokens.",
    },
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://openai.com/api/pricing/",
    notes: "Verify exact Astra revision ($8–$10 / $40–$50 band in search).",
  },
  {
    id: "openai/gpt-6.2-sol",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6.2 Sol",
    qualityTier: 2,
    inputUsdPer1M: 2.0,
    outputUsdPer1M: 10.0,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.075,
    cacheWriteMultiplier: 1.25,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0,
    stacksCacheAndBatch: false,
    contextCliff: {
      thresholdTokens: 272_000,
      inputUsdPer1M: 4.0,
      outputUsdPer1M: 15.0,
      note: "OpenAI long-context cliff applies above 272K input tokens.",
    },
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://openai.com/api/pricing/",
    notes: "Cached read mid-point ($0.10–$0.20 / 1M → 0.075×). Batch & cache do not stack.",
  },
  {
    id: "openai/gpt-6-terra",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6 Terra",
    qualityTier: 2,
    inputUsdPer1M: 1.0,
    outputUsdPer1M: 5.0,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.05,
    cacheWriteMultiplier: 1.25,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0,
    stacksCacheAndBatch: false,
    contextCliff: {
      thresholdTokens: 272_000,
      inputUsdPer1M: 2.0,
      outputUsdPer1M: 7.5,
      note: "OpenAI long-context cliff applies above 272K input tokens.",
    },
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://openai.com/api/pricing/",
    notes: "Cached read $0.05 / 1M. Long-context cliff >272K tokens.",
  },
  {
    id: "openai/gpt-6-luna",
    provider: "openai",
    providerName: "OpenAI",
    name: "GPT-6 Luna",
    qualityTier: 1,
    inputUsdPer1M: 0.1,
    outputUsdPer1M: 0.5,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.25,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0,
    stacksCacheAndBatch: false,
    contextCliff: {
      thresholdTokens: 272_000,
      inputUsdPer1M: 0.2,
      outputUsdPer1M: 0.75,
      note: "OpenAI long-context cliff applies above 272K input tokens.",
    },
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://openai.com/api/pricing/",
    notes: "Cached read $0.01 / 1M. High-throughput small tier.",
  },

  // ---------------------------------------------------------------------------
  // Anthropic — https://platform.claude.com/docs/pricing
  // Per-model minCacheTokens (512–4,096); write 1.25x (5m) / 2x (1h).
  // Batch 50% off in/out/cache. Cache + Batch STACK (30%–98% best-effort hit rate).
  // ---------------------------------------------------------------------------
  {
    id: "anthropic/claude-fable-5.2",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Fable 5.2",
    qualityTier: 3,
    inputUsdPer1M: 8.0,
    outputUsdPer1M: 40.0,
    minCacheTokens: 4096,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.25,
    cacheTtlMinutes: 5,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.65,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://platform.claude.com/docs/pricing",
    notes: "Flagship tier. Batch cache hit rate modeled conservatively at 65% (30%–98% range).",
  },
  {
    id: "anthropic/claude-opus-5.6",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Opus 5.6",
    qualityTier: 3,
    inputUsdPer1M: 4.0,
    outputUsdPer1M: 20.0,
    minCacheTokens: 2048,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.25,
    cacheTtlMinutes: 5,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.65,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://platform.claude.com/docs/pricing",
    notes: "5-min default TTL (1.25× write). Low traffic decays hit rate to 0%.",
  },
  {
    id: "anthropic/claude-sonnet-5.6",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Sonnet 5.6",
    qualityTier: 2,
    inputUsdPer1M: 2.0,
    outputUsdPer1M: 10.0,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.25,
    cacheTtlMinutes: 5,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.65,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://platform.claude.com/docs/pricing",
    notes: "Workhorse Tier 2 model. Cache + Batch stack with 65% conservative hit factor.",
  },
  {
    id: "anthropic/claude-haiku-5.5",
    provider: "anthropic",
    providerName: "Anthropic",
    name: "Claude Haiku 5.5",
    qualityTier: 1,
    inputUsdPer1M: 0.1,
    outputUsdPer1M: 0.5,
    minCacheTokens: 512,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.25,
    cacheTtlMinutes: 5,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.65,
    stacksCacheAndBatch: true,
    contextCliff: {
      thresholdTokens: 100_000,
      inputUsdPer1M: 0.5,
      outputUsdPer1M: 2.5,
      note: "Haiku 5.5 steps up 5× above 100K input tokens ($0.50/$2.50).",
    },
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://platform.claude.com/docs/pricing",
    notes: "Sharp >100K input cliff ($0.10/$0.50 → $0.50/$2.50).",
  },

  // ---------------------------------------------------------------------------
  // Google Gemini — https://ai.google.dev/pricing
  // Cache read 0.05x–0.15x; Gemini 4 write 1.25x eff. 2027-01-12.
  // Gemini 3+: Cache + Batch STACK.
  // ---------------------------------------------------------------------------
  {
    id: "google/gemini-4-carbon",
    provider: "google",
    providerName: "Google Gemini",
    name: "Gemini 4 Carbon",
    qualityTier: 3,
    inputUsdPer1M: 4.0,
    outputUsdPer1M: 20.0,
    minCacheTokens: 2048,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 60,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://ai.google.dev/pricing",
    notes: "Gemini 4 cache write surcharge (1.25×) takes effect 2027-01-12.",
  },
  {
    id: "google/gemini-4-neon",
    provider: "google",
    providerName: "Google Gemini",
    name: "Gemini 4 Neon",
    qualityTier: 3,
    inputUsdPer1M: 3.0,
    outputUsdPer1M: 15.0,
    minCacheTokens: 2048,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 60,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://ai.google.dev/pricing",
    notes: "Global endpoint pricing. Write surcharge (1.25×) scheduled 2027-01-12.",
  },
  {
    id: "google/gemini-4-hydrogen",
    provider: "google",
    providerName: "Google Gemini",
    name: "Gemini 4 Hydrogen",
    qualityTier: 2,
    inputUsdPer1M: 1.5,
    outputUsdPer1M: 7.5,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 60,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://ai.google.dev/pricing",
    notes: "Verify live cached read rate (0.05×–0.15× range). Write 1.25× eff. 2027-01-12.",
  },
  {
    id: "google/gemini-3.8-flash",
    provider: "google",
    providerName: "Google Gemini",
    name: "Gemini 3.8 Flash",
    qualityTier: 2,
    inputUsdPer1M: 0.75,
    outputUsdPer1M: 3.75,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 60,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://ai.google.dev/pricing",
    notes: "Scheduled price increase to $1.50/$7.50 per 1M tokens on 2027-01-01.",
  },
  {
    id: "google/gemini-3.1-flash-lite",
    provider: "google",
    providerName: "Google Gemini",
    name: "Gemini 3.1 Flash-Lite",
    qualityTier: 1,
    inputUsdPer1M: 0.25,
    outputUsdPer1M: 1.5,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 60,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://ai.google.dev/pricing",
    notes: "Fast low-cost Gemini 3+ tier. Cache + Batch stack.",
  },

  // ---------------------------------------------------------------------------
  // Mistral AI — https://docs.mistral.ai/inference/pricing/
  // prompt_cache_key read 0.1x; Batch 50% off all token types; Cache + Batch STACK.
  // ---------------------------------------------------------------------------
  {
    id: "mistral/magistral-medium",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Magistral Medium",
    qualityTier: 2,
    inputUsdPer1M: 2.0,
    outputUsdPer1M: 5.0,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://docs.mistral.ai/inference/pricing/",
    notes: "Reasoning-oriented Mistral tier. Cache + Batch stack.",
  },
  {
    id: "mistral/mistral-large-4",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Large 4",
    qualityTier: 2,
    inputUsdPer1M: 0.7,
    outputUsdPer1M: 2.1,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://docs.mistral.ai/inference/pricing/",
    notes: "Verify live Mistral Large 4 revision pricing.",
  },
  {
    id: "mistral/codestral",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Codestral",
    qualityTier: 2,
    inputUsdPer1M: 0.3,
    outputUsdPer1M: 0.9,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://docs.mistral.ai/inference/pricing/",
    notes: "Code-specialized mid-tier model.",
  },
  {
    id: "mistral/mistral-small-4",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Mistral Small 4",
    qualityTier: 1,
    inputUsdPer1M: 0.15,
    outputUsdPer1M: 0.6,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://docs.mistral.ai/inference/pricing/",
    notes: "Cache reads at 0.1× via prompt_cache_key. Batch stacks.",
  },
  {
    id: "mistral/ministral-3",
    provider: "mistral",
    providerName: "Mistral AI",
    name: "Ministral 3",
    qualityTier: 1,
    inputUsdPer1M: 0.1,
    outputUsdPer1M: 0.1,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 30,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0.85,
    stacksCacheAndBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://docs.mistral.ai/inference/pricing/",
    notes: "Lightweight extraction/classification tier ($0.10–$0.20 band).",
  },

  // ---------------------------------------------------------------------------
  // DeepSeek — https://api-docs.deepseek.com
  // Only 2 models (documented honestly). NO Batch API.
  // Off-peak = 50% off peak rates (nights, weekends, CN holidays).
  // Off-peak stacks with automatic prefix cache (0.02x–0.033x).
  // ---------------------------------------------------------------------------
  {
    id: "deepseek/deepseek-v4-pro",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek V4 Pro",
    qualityTier: 2,
    inputUsdPer1M: 1.32,
    outputUsdPer1M: 3.96,
    minCacheTokens: 64,
    cacheReadMultiplier: 0.033,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 120,
    supportsBatch: false,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 1.0,
    stacksCacheAndBatch: true,
    usesOffPeakInsteadOfBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://api-docs.deepseek.com",
    notes: "No Batch API. Peak $1.32/$3.96; off-peak 50% off ($0.66/$1.98) stacks with auto prefix cache.",
  },
  {
    id: "deepseek/deepseek-flash",
    provider: "deepseek",
    providerName: "DeepSeek",
    name: "DeepSeek Flash",
    qualityTier: 1,
    inputUsdPer1M: 0.3,
    outputUsdPer1M: 1.2,
    minCacheTokens: 64,
    cacheReadMultiplier: 0.02,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 120,
    supportsBatch: false,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 1.0,
    stacksCacheAndBatch: true,
    usesOffPeakInsteadOfBatch: true,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://api-docs.deepseek.com",
    notes: "No Batch API. Peak $0.30/$1.20; off-peak 50% off ($0.15/$0.60) stacks with auto prefix cache.",
  },

  // ---------------------------------------------------------------------------
  // Groq (open-weight) — https://groq.com/pricing
  // Auto cache on GPT-OSS (50% off input, 2h TTL). Batch 50% off. No stacking.
  // ---------------------------------------------------------------------------
  {
    id: "groq/qwen3.8-27b",
    provider: "groq",
    providerName: "Groq",
    name: "Qwen 3.8 27B",
    qualityTier: 2,
    inputUsdPer1M: 0.8,
    outputUsdPer1M: 4.0,
    minCacheTokens: 1024,
    cacheReadMultiplier: 1.0,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 120,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0,
    stacksCacheAndBatch: false,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://groq.com/pricing",
    notes: "No prompt caching discount modeled for Qwen 3.8 27B; batch is 50% off.",
  },
  {
    id: "groq/gpt-oss-120b",
    provider: "groq",
    providerName: "Groq",
    name: "GPT-OSS 120B",
    qualityTier: 2,
    inputUsdPer1M: 0.15,
    outputUsdPer1M: 0.6,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.5,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 120,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0,
    stacksCacheAndBatch: false,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://groq.com/pricing",
    notes: "Auto cache: 50% off input (2h TTL). Cache + Batch do not stack.",
  },
  {
    id: "groq/gpt-oss-20b",
    provider: "groq",
    providerName: "Groq",
    name: "GPT-OSS 20B",
    qualityTier: 1,
    inputUsdPer1M: 0.075,
    outputUsdPer1M: 0.3,
    minCacheTokens: 1024,
    cacheReadMultiplier: 0.5,
    cacheWriteMultiplier: 1.0,
    cacheTtlMinutes: 120,
    supportsBatch: true,
    batchMultiplier: 0.5,
    batchCacheHitFactor: 0,
    stacksCacheAndBatch: false,
    effectiveDate: PRICING_SNAPSHOT_DATE,
    sourceUrl: "https://groq.com/pricing",
    notes: "Auto cache: 50% off input (2h TTL). Cache + Batch do not stack.",
  },
];

export const MODELS_BY_ID: Record<string, ModelPricing> = Object.fromEntries(
  MODELS.map((m) => [m.id, m]),
);

export const MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

export function getModelById(id: string): ModelPricing | undefined {
  return MODELS_BY_ID[id];
}
