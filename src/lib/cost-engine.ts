import {
  TASK_BENCHMARKS,
  resolveMinQualityTier,
  type QualityTier,
} from "@/data/benchmarks";
import {
  MODELS,
  getModelById,
  type ModelPricing,
} from "@/data/models";
import type { WorkloadLine } from "@/lib/schema";

export const HOURS_PER_MONTH = 730;
export const METERLINE_COMMIT_DISCOUNT = 0.2;
export const HIGH_SPEND_CTA_THRESHOLD_USD = 1_000;
export const LEAN_STACK_THRESHOLD_USD = 50;

export interface EffectiveRates {
  inputUsdPer1M: number;
  outputUsdPer1M: number;
  cacheReadMultiplier: number;
  cliffTriggered: boolean;
  cliffNote: string | null;
}

export interface AlternativeModel {
  modelId: string;
  provider: string;
  providerName: string;
  name: string;
  qualityTier: QualityTier;
  monthlyCostUsd: number;
  savingsVsBaselineUsd: number;
  savingsPct: number;
  sourceUrl: string;
}

export interface LeverSummary {
  id: "downgrade" | "routing" | "caching" | "batch" | "meterline";
  label: string;
  shortLabel: string;
  savingsMonthlyUsd: number;
  costAfterMonthlyUsd: number;
  savingsPctOfBaseline: number;
  detail: string;
}

export interface WorkloadCostResult {
  workloadId: string;
  label: string;
  baselineModel: ModelPricing;
  selectedModel: ModelPricing;
  routedModel: ModelPricing | null;
  routingApplied: boolean;
  routingEasyShare: number;
  routingOverheadMonthlyUsd: number;
  minQualityTier: QualityTier;
  safetyFloorTier: QualityTier;
  effectiveCacheHitRate: number;
  cacheGateReason: string | null;
  batchMode: "batch" | "off-peak" | "none";
  cliffTriggered: boolean;
  cliffNote: string | null;
  c0BaselineMonthlyUsd: number;
  s1DowngradeMonthlyUsd: number;
  c1AfterDowngradeMonthlyUsd: number;
  s2RoutingMonthlyUsd: number;
  c2AfterRoutingMonthlyUsd: number;
  s3CachingMonthlyUsd: number;
  c3AfterCachingMonthlyUsd: number;
  s4BatchMonthlyUsd: number;
  c4SelfServeMonthlyUsd: number;
  s5MeterlineMonthlyUsd: number;
  c5MeterlineMonthlyUsd: number;
  reconciliationDiffUsd: number;
  topAlternatives: AlternativeModel[];
  notes: string[];
}

export type SpendTierCta = "meterline_high" | "standard" | "lean_stack";

export interface AuditCostResult {
  workloads: WorkloadCostResult[];
  c0BaselineMonthlyUsd: number;
  s1DowngradeMonthlyUsd: number;
  c1AfterDowngradeMonthlyUsd: number;
  s2RoutingMonthlyUsd: number;
  c2AfterRoutingMonthlyUsd: number;
  s3CachingMonthlyUsd: number;
  c3AfterCachingMonthlyUsd: number;
  s4BatchMonthlyUsd: number;
  c4SelfServeMonthlyUsd: number;
  s5MeterlineMonthlyUsd: number;
  c5MeterlineMonthlyUsd: number;
  selfServeSavingsMonthlyUsd: number;
  selfServeSavingsAnnualUsd: number;
  totalSavingsMonthlyUsd: number;
  totalSavingsAnnualUsd: number;
  totalSavingsPct: number;
  reconciliationDiffUsd: number;
  levers: LeverSummary[];
  topLever: LeverSummary;
  spendTierCta: SpendTierCta;
}

/**
 * Resolve per-1M rates including long-context pricing cliffs
 * (e.g., OpenAI >272K input tokens, Anthropic Haiku 5.5 >100K input tokens).
 */
export function getEffectiveRates(
  model: ModelPricing,
  avgInputTokens: number,
): EffectiveRates {
  const cliff = model.contextCliff;
  if (cliff && avgInputTokens > cliff.thresholdTokens) {
    return {
      inputUsdPer1M: cliff.inputUsdPer1M,
      outputUsdPer1M: cliff.outputUsdPer1M,
      cacheReadMultiplier: cliff.cacheReadMultiplier ?? model.cacheReadMultiplier,
      cliffTriggered: true,
      cliffNote: cliff.note,
    };
  }
  return {
    inputUsdPer1M: model.inputUsdPer1M,
    outputUsdPer1M: model.outputUsdPer1M,
    cacheReadMultiplier: model.cacheReadMultiplier,
    cliffTriggered: false,
    cliffNote: null,
  };
}

/**
 * Compute base monthly cost for a model and request volume (no cache, no batch).
 */
export function computeRawMonthlyCost(
  model: ModelPricing,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const rates = getEffectiveRates(model, avgInputTokens);
  const inputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const outputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  return inputM * rates.inputUsdPer1M + outputM * rates.outputUsdPer1M;
}

/**
 * Effective prompt cache hit rate after TTL cadence decay.
 * Low traffic (< 1 request per TTL window) expires the prefix before the next hit.
 */
export function computeEffectiveCacheHitRate(
  requestsPerMonth: number,
  cacheTtlMinutes: number,
  requestedHitRate: number,
): { effectiveHitRate: number; decayedByTtl: boolean; minReqPerHour: number; actualReqPerHour: number } {
  const clamped = Math.max(0, Math.min(1, requestedHitRate));
  const actualReqPerHour = requestsPerMonth / HOURS_PER_MONTH;
  const minReqPerHour = 60 / Math.max(1, cacheTtlMinutes);

  if (clamped === 0) {
    return {
      effectiveHitRate: 0,
      decayedByTtl: false,
      minReqPerHour,
      actualReqPerHour,
    };
  }

  if (actualReqPerHour < minReqPerHour) {
    return {
      effectiveHitRate: 0,
      decayedByTtl: true,
      minReqPerHour,
      actualReqPerHour,
    };
  }

  return {
    effectiveHitRate: clamped,
    decayedByTtl: false,
    minReqPerHour,
    actualReqPerHour,
  };
}

/**
 * Compute monthly cost for a single model slice with optional caching and/or batch/off-peak.
 */
function computeModelSliceCost(params: {
  model: ModelPricing;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  cachedPrefixTokens: number;
  cacheHitRate: number;
  batchableShare: number;
}): {
  rawCost: number;
  cachedCost: number;
  finalCost: number;
  cacheApplied: boolean;
  effectiveHitRate: number;
  cacheGateReason: string | null;
} {
  const {
    model,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
    cachedPrefixTokens,
    cacheHitRate,
    batchableShare,
  } = params;

  const rates = getEffectiveRates(model, avgInputTokens);
  const rawInputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
  const rawOutputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;
  const rawCost = rawInputM * rates.inputUsdPer1M + rawOutputM * rates.outputUsdPer1M;

  const clampedPrefix = Math.max(0, Math.min(cachedPrefixTokens, avgInputTokens));
  const prefixEligible = clampedPrefix >= model.minCacheTokens;
  const ttlResult = computeEffectiveCacheHitRate(
    requestsPerMonth,
    model.cacheTtlMinutes,
    cacheHitRate,
  );

  let cacheGateReason: string | null = null;
  if (cacheHitRate > 0 && clampedPrefix > 0 && !prefixEligible) {
    cacheGateReason = `Prefix ${clampedPrefix.toLocaleString()} tokens is below ${model.name}'s ${model.minCacheTokens.toLocaleString()}-token cache minimum.`;
  } else if (cacheHitRate > 0 && prefixEligible && ttlResult.decayedByTtl) {
    cacheGateReason = `Traffic (${ttlResult.actualReqPerHour.toFixed(1)} req/hr) is below ${ttlResult.minReqPerHour.toFixed(1)} req/hr needed to keep the ${model.cacheTtlMinutes}-min cache TTL warm.`;
  }

  const effectiveHitRate = prefixEligible ? ttlResult.effectiveHitRate : 0;

  const evalCachedOnly = (hitRate: number): number => {
    if (hitRate <= 0 || clampedPrefix <= 0) return rawCost;
    const dynamicInputTokens = avgInputTokens - clampedPrefix;
    const prefixM = (requestsPerMonth * clampedPrefix) / 1_000_000;
    const dynamicM = (requestsPerMonth * dynamicInputTokens) / 1_000_000;

    const inputCost =
      dynamicM * rates.inputUsdPer1M +
      prefixM * hitRate * rates.inputUsdPer1M * rates.cacheReadMultiplier +
      prefixM * (1 - hitRate) * rates.inputUsdPer1M * model.cacheWriteMultiplier;

    // Output tokens are never discounted by prompt caching.
    const outputCost = rawOutputM * rates.outputUsdPer1M;
    return Math.min(rawCost, inputCost + outputCost);
  };

  const cachedCost = evalCachedOnly(effectiveHitRate);
  const b = Math.max(0, Math.min(1, batchableShare));
  const canDiscountAsync = model.supportsBatch || Boolean(model.usesOffPeakInsteadOfBatch);

  let finalCost = cachedCost;
  if (b > 0 && canDiscountAsync) {
    const batchOnlyCost = rawCost * model.batchMultiplier;
    const asyncUnitCost = model.stacksCacheAndBatch
      ? evalCachedOnly(effectiveHitRate * model.batchCacheHitFactor) *
        model.batchMultiplier
      : Math.min(cachedCost, batchOnlyCost);

    finalCost = (1 - b) * cachedCost + b * asyncUnitCost;
  }

  return {
    rawCost,
    cachedCost,
    finalCost: Math.min(cachedCost, finalCost),
    cacheApplied: cachedCost < rawCost,
    effectiveHitRate,
    cacheGateReason,
  };
}

/**
 * Compute the 5-lever additive savings breakdown for a single workload line.
 * Invariant: C0 - (S1 + S2 + S3 + S4 + S5) === C5 (within 1e-9).
 */
export function calculateWorkloadCost(workload: WorkloadLine): WorkloadCostResult {
  const baselineModel = getModelById(workload.modelId);
  if (!baselineModel) {
    throw new Error(`Unknown model id: ${workload.modelId}`);
  }

  const benchmark = TASK_BENCHMARKS[workload.taskType];
  const minQualityTier = resolveMinQualityTier(
    workload.taskType,
    workload.qualityPreference,
  );
  const notes: string[] = [];

  const baselineRates = getEffectiveRates(baselineModel, workload.avgInputTokens);
  if (baselineRates.cliffTriggered && baselineRates.cliffNote) {
    notes.push(baselineRates.cliffNote);
  }

  // Baseline C0: published price * monthly volume (with context cliffs)
  const c0 = computeRawMonthlyCost(
    baselineModel,
    workload.requestsPerMonth,
    workload.avgInputTokens,
    workload.avgOutputTokens,
  );

  // Eligible models for Lever 1 (downgrade)
  const eligiblePool = MODELS.filter((m) => {
    if (m.qualityTier < minQualityTier) return false;
    if (!workload.allowProviderSwitch && m.provider !== baselineModel.provider) {
      return false;
    }
    return true;
  });

  const rankedAlternatives: AlternativeModel[] = eligiblePool
    .map((m) => {
      const monthlyCostUsd = computeRawMonthlyCost(
        m,
        workload.requestsPerMonth,
        workload.avgInputTokens,
        workload.avgOutputTokens,
      );
      const savingsVsBaselineUsd = Math.max(0, c0 - monthlyCostUsd);
      return {
        modelId: m.id,
        provider: m.provider,
        providerName: m.providerName,
        name: m.name,
        qualityTier: m.qualityTier,
        monthlyCostUsd,
        savingsVsBaselineUsd,
        savingsPct: c0 > 0 ? (savingsVsBaselineUsd / c0) * 100 : 0,
        sourceUrl: m.sourceUrl,
      };
    })
    .sort((a, b) => a.monthlyCostUsd - b.monthlyCostUsd);

  const cheapestEligible = rankedAlternatives[0];
  let selectedModel = baselineModel;
  let c1 = c0;
  if (cheapestEligible && cheapestEligible.monthlyCostUsd < c0) {
    const candidate = getModelById(cheapestEligible.modelId);
    if (candidate) {
      selectedModel = candidate;
      c1 = cheapestEligible.monthlyCostUsd;
    }
  }
  const s1 = Math.max(0, c0 - c1);

  if (selectedModel.id !== baselineModel.id) {
    notes.push(
      `Model downgrade switches from ${baselineModel.name} to ${selectedModel.name} (Tier ${selectedModel.qualityTier}) meeting the "${workload.qualityPreference}" bar for ${benchmark.label}.`,
    );
  }

  // Lever 2: Smart Routing (only if enabled and M1 strictly above an eligible lower model >= safety floor)
  let routedModel: ModelPricing | null = null;
  let routingApplied = false;
  let routingOverheadMonthlyUsd = 0;
  let c2 = c1;

  if (workload.enableRouting && selectedModel.qualityTier > benchmark.safetyFloorTier) {
    const routingPool = MODELS.filter((m) => {
      if (m.qualityTier < benchmark.safetyFloorTier) return false;
      if (m.qualityTier >= selectedModel.qualityTier) return false;
      if (!workload.allowProviderSwitch && m.provider !== selectedModel.provider) {
        return false;
      }
      return true;
    });

    let cheapestRouter: { model: ModelPricing; rawCost: number } | null = null;
    for (const candidate of routingPool) {
      const candidateCost = computeRawMonthlyCost(
        candidate,
        workload.requestsPerMonth,
        workload.avgInputTokens,
        workload.avgOutputTokens,
      );
      if (!cheapestRouter || candidateCost < cheapestRouter.rawCost) {
        cheapestRouter = { model: candidate, rawCost: candidateCost };
      }
    }

    if (cheapestRouter && cheapestRouter.rawCost < c1) {
      const easyShare = benchmark.routingEasyShare;
      const overhead =
        (workload.requestsPerMonth / 1_000) * benchmark.classifierCostPer1kReqUsd;
      const routedRaw =
        (1 - easyShare) * c1 + easyShare * cheapestRouter.rawCost + overhead;

      if (routedRaw < c1) {
        routedModel = cheapestRouter.model;
        routingApplied = true;
        routingOverheadMonthlyUsd = overhead;
        c2 = routedRaw;
        notes.push(
          `Smart routing sends ${Math.round(easyShare * 100)}% of ${benchmark.label} traffic to ${routedModel.name} via ${benchmark.routingMethod} routing${overhead > 0 ? ` ($${overhead.toFixed(2)}/mo classifier overhead)` : " ($0 overhead)"}.`,
        );
      }
    }
  }
  const s2 = Math.max(0, c1 - c2);

  // Lever 3 (Prompt Caching) & Lever 4 (Batch / Off-Peak) computed cleanly on the active mix
  const easyShare = routingApplied && routedModel ? benchmark.routingEasyShare : 0;
  const primaryRequests = workload.requestsPerMonth * (1 - easyShare);
  const routedRequests = workload.requestsPerMonth * easyShare;

  const primarySlice = computeModelSliceCost({
    model: selectedModel,
    requestsPerMonth: primaryRequests,
    avgInputTokens: workload.avgInputTokens,
    avgOutputTokens: workload.avgOutputTokens,
    cachedPrefixTokens: workload.cachedPrefixTokens,
    cacheHitRate: workload.cacheHitRate,
    batchableShare: workload.batchableShare,
  });

  const routedSlice =
    routingApplied && routedModel
      ? computeModelSliceCost({
          model: routedModel,
          requestsPerMonth: routedRequests,
          avgInputTokens: workload.avgInputTokens,
          avgOutputTokens: workload.avgOutputTokens,
          cachedPrefixTokens: workload.cachedPrefixTokens,
          cacheHitRate: workload.cacheHitRate,
          batchableShare: workload.batchableShare,
        })
      : null;

  const c3 =
    primarySlice.cachedCost +
    (routedSlice ? routedSlice.cachedCost : 0) +
    routingOverheadMonthlyUsd;
  const s3 = Math.max(0, c2 - c3);

  const c4 =
    primarySlice.finalCost +
    (routedSlice ? routedSlice.finalCost : 0) +
    routingOverheadMonthlyUsd;
  const s4 = Math.max(0, c3 - c4);

  const cacheGateReason = primarySlice.cacheGateReason;
  if (cacheGateReason) {
    notes.push(cacheGateReason);
  }

  let batchMode: "batch" | "off-peak" | "none" = "none";
  if (s4 > 0) {
    batchMode = selectedModel.usesOffPeakInsteadOfBatch ? "off-peak" : "batch";
    if (selectedModel.usesOffPeakInsteadOfBatch) {
      notes.push(
        `${selectedModel.name} has no Batch API; savings model DeepSeek's 50% off-peak pricing (nights, weekends, CN holidays) stacked with prefix cache.`,
      );
    } else if (!selectedModel.stacksCacheAndBatch) {
      notes.push(
        `${selectedModel.name} does not stack cache and batch discounts; async traffic takes min(cache, batch).`,
      );
    } else if (selectedModel.provider === "anthropic") {
      notes.push(
        `Anthropic batch cache hit rate is discounted conservatively (${Math.round(selectedModel.batchCacheHitFactor * 100)}% of real-time hit rate, inside the published 30%–98% range).`,
      );
    }
  }

  // Lever 5: Meterline committed capacity (20% off optimized self-serve C4)
  const s5 = c4 * METERLINE_COMMIT_DISCOUNT;
  const c5 = c4 - s5;

  const reconciliationDiffUsd = Math.abs(c0 - (s1 + s2 + s3 + s4 + s5) - c5);

  return {
    workloadId: workload.id,
    label: workload.label,
    baselineModel,
    selectedModel,
    routedModel,
    routingApplied,
    routingEasyShare: easyShare,
    routingOverheadMonthlyUsd,
    minQualityTier,
    safetyFloorTier: benchmark.safetyFloorTier,
    effectiveCacheHitRate: primarySlice.effectiveHitRate,
    cacheGateReason,
    batchMode,
    cliffTriggered: baselineRates.cliffTriggered,
    cliffNote: baselineRates.cliffNote,
    c0BaselineMonthlyUsd: c0,
    s1DowngradeMonthlyUsd: s1,
    c1AfterDowngradeMonthlyUsd: c1,
    s2RoutingMonthlyUsd: s2,
    c2AfterRoutingMonthlyUsd: c2,
    s3CachingMonthlyUsd: s3,
    c3AfterCachingMonthlyUsd: c3,
    s4BatchMonthlyUsd: s4,
    c4SelfServeMonthlyUsd: c4,
    s5MeterlineMonthlyUsd: s5,
    c5MeterlineMonthlyUsd: c5,
    reconciliationDiffUsd,
    topAlternatives: rankedAlternatives.slice(0, 3),
    notes,
  };
}

/**
 * Aggregate cost optimization results across all workload lines.
 */
export function calculateAuditCost(workloads: readonly WorkloadLine[]): AuditCostResult {
  const results = workloads.map(calculateWorkloadCost);

  const sum = (fn: (r: WorkloadCostResult) => number) =>
    results.reduce((acc, r) => acc + fn(r), 0);

  const c0 = sum((r) => r.c0BaselineMonthlyUsd);
  const s1 = sum((r) => r.s1DowngradeMonthlyUsd);
  const c1 = sum((r) => r.c1AfterDowngradeMonthlyUsd);
  const s2 = sum((r) => r.s2RoutingMonthlyUsd);
  const c2 = sum((r) => r.c2AfterRoutingMonthlyUsd);
  const s3 = sum((r) => r.s3CachingMonthlyUsd);
  const c3 = sum((r) => r.c3AfterCachingMonthlyUsd);
  const s4 = sum((r) => r.s4BatchMonthlyUsd);
  const c4 = sum((r) => r.c4SelfServeMonthlyUsd);
  const s5 = sum((r) => r.s5MeterlineMonthlyUsd);
  const c5 = sum((r) => r.c5MeterlineMonthlyUsd);

  const reconciliationDiffUsd = Math.abs(c0 - (s1 + s2 + s3 + s4 + s5) - c5);
  const pct = (savings: number) => (c0 > 0 ? (savings / c0) * 100 : 0);

  const levers: LeverSummary[] = [
    {
      id: "downgrade",
      label: "1. Model Downgrade",
      shortLabel: "Downgrade",
      savingsMonthlyUsd: s1,
      costAfterMonthlyUsd: c1,
      savingsPctOfBaseline: pct(s1),
      detail: "Cheapest verified model meeting your task quality floor.",
    },
    {
      id: "routing",
      label: "2. Smart Routing",
      shortLabel: "Routing",
      savingsMonthlyUsd: s2,
      costAfterMonthlyUsd: c2,
      savingsPctOfBaseline: pct(s2),
      detail: "Routes routine traffic to a lighter model above the safety floor.",
    },
    {
      id: "caching",
      label: "3. Prompt Caching",
      shortLabel: "Caching",
      savingsMonthlyUsd: s3,
      costAfterMonthlyUsd: c3,
      savingsPctOfBaseline: pct(s3),
      detail: "Applies per-model minimum prefix tokens and TTL cadence decay.",
    },
    {
      id: "batch",
      label: "4. Batch / Off-Peak",
      shortLabel: "Batch / Off-Peak",
      savingsMonthlyUsd: s4,
      costAfterMonthlyUsd: c4,
      savingsPctOfBaseline: pct(s4),
      detail: "Async 50% batch or DeepSeek off-peak with accurate stacking rules.",
    },
    {
      id: "meterline",
      label: "5. Meterline Commit (-20%)",
      shortLabel: "Meterline",
      savingsMonthlyUsd: s5,
      costAfterMonthlyUsd: c5,
      savingsPctOfBaseline: pct(s5),
      detail: "Applied last on the already-optimized self-serve bill.",
    },
  ];

  const topLever = levers.reduce((best, curr) =>
    curr.savingsMonthlyUsd > best.savingsMonthlyUsd ? curr : best,
  );

  const totalSavingsMonthlyUsd = c0 - c5;

  let spendTierCta: SpendTierCta = "standard";
  if (totalSavingsMonthlyUsd > HIGH_SPEND_CTA_THRESHOLD_USD) {
    spendTierCta = "meterline_high";
  } else if (totalSavingsMonthlyUsd < LEAN_STACK_THRESHOLD_USD) {
    spendTierCta = "lean_stack";
  }

  return {
    workloads: results,
    c0BaselineMonthlyUsd: c0,
    s1DowngradeMonthlyUsd: s1,
    c1AfterDowngradeMonthlyUsd: c1,
    s2RoutingMonthlyUsd: s2,
    c2AfterRoutingMonthlyUsd: c2,
    s3CachingMonthlyUsd: s3,
    c3AfterCachingMonthlyUsd: c3,
    s4BatchMonthlyUsd: s4,
    c4SelfServeMonthlyUsd: c4,
    s5MeterlineMonthlyUsd: s5,
    c5MeterlineMonthlyUsd: c5,
    selfServeSavingsMonthlyUsd: c0 - c4,
    selfServeSavingsAnnualUsd: (c0 - c4) * 12,
    totalSavingsMonthlyUsd,
    totalSavingsAnnualUsd: totalSavingsMonthlyUsd * 12,
    totalSavingsPct: pct(totalSavingsMonthlyUsd),
    reconciliationDiffUsd,
    levers,
    topLever,
    spendTierCta,
  };
}

export function formatUsd(amount: number, opts?: { compact?: boolean }): string {
  if (!Number.isFinite(amount)) return "$0";
  if (opts?.compact && Math.abs(amount) >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (opts?.compact && Math.abs(amount) >= 10_000) {
    return `$${(amount / 1_000).toFixed(1)}k`;
  }
  if (Math.abs(amount) >= 1_000) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
