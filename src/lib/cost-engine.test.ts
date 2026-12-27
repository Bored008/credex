import { describe, expect, it } from "vitest";
import {
  calculateAuditCost,
  calculateWorkloadCost,
  computeEffectiveCacheHitRate,
  computeRawMonthlyCost,
  getEffectiveRates,
} from "@/lib/cost-engine";
import { getModelById } from "@/data/models";
import { DEFAULT_LEAN_WORKLOADS, DEFAULT_STARTUP_WORKLOADS } from "@/lib/schema";

const EPSILON = 1e-9;

describe("cost-engine", () => {
  it("computes exact baseline cost C0 for standard pricing", () => {
    const model = getModelById("openai/gpt-6.2-sol")!;
    // 100k req * 1000 input = 100M input ($2/1M = $200)
    // 100k req * 500 output = 50M output ($10/1M = $500)
    const c0 = computeRawMonthlyCost(model, 100_000, 1_000, 500);
    expect(c0).toBeCloseTo(700, 9);
  });

  it("applies long-context cliffs for OpenAI (>272K) and Haiku 5.5 (>100K)", () => {
    const astra = getModelById("openai/gpt-6.3-astra")!;
    expect(getEffectiveRates(astra, 272_000).cliffTriggered).toBe(false);
    expect(getEffectiveRates(astra, 272_001).cliffTriggered).toBe(true);
    expect(getEffectiveRates(astra, 300_000).inputUsdPer1M).toBe(20);

    const haiku = getModelById("anthropic/claude-haiku-5.5")!;
    expect(getEffectiveRates(haiku, 100_000).cliffTriggered).toBe(false);
    expect(getEffectiveRates(haiku, 120_000).cliffTriggered).toBe(true);
    expect(getEffectiveRates(haiku, 120_000).inputUsdPer1M).toBe(0.5);
    expect(getEffectiveRates(haiku, 120_000).outputUsdPer1M).toBe(2.5);
  });

  it("reconciles all 5 levers to the exact penny (zero double counting)", () => {
    const audit = calculateAuditCost(DEFAULT_STARTUP_WORKLOADS);
    expect(audit.reconciliationDiffUsd).toBeLessThan(EPSILON);
    expect(audit.c0BaselineMonthlyUsd).toBeGreaterThan(audit.c4SelfServeMonthlyUsd);
    expect(audit.c5MeterlineMonthlyUsd).toBeCloseTo(
      audit.c4SelfServeMonthlyUsd * 0.8,
      9,
    );
    expect(audit.s5MeterlineMonthlyUsd).toBeCloseTo(
      audit.c4SelfServeMonthlyUsd * 0.2,
      9,
    );

    const sumSavings =
      audit.s1DowngradeMonthlyUsd +
      audit.s2RoutingMonthlyUsd +
      audit.s3CachingMonthlyUsd +
      audit.s4BatchMonthlyUsd +
      audit.s5MeterlineMonthlyUsd;
    expect(audit.c0BaselineMonthlyUsd - sumSavings).toBeCloseTo(
      audit.c5MeterlineMonthlyUsd,
      9,
    );
  });

  it("enforces Tier 2 safety floor on agentic and code tasks even when cheapest is selected", () => {
    const result = calculateWorkloadCost({
      id: "agent-test",
      label: "Tool Calling Agent",
      modelId: "openai/gpt-6.3-astra",
      taskType: "agentic",
      qualityPreference: "cheapest",
      requestsPerMonth: 50_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 600,
      cachedPrefixTokens: 2_000,
      cacheHitRate: 0.7,
      batchableShare: 0,
      allowProviderSwitch: true,
      enableRouting: true,
    });

    expect(result.safetyFloorTier).toBe(2);
    expect(result.minQualityTier).toBe(2);
    expect(result.selectedModel.qualityTier).toBeGreaterThanOrEqual(2);
    // Routing cannot drop below Tier 2 safety floor
    expect(result.routingApplied).toBe(false);
    expect(result.s2RoutingMonthlyUsd).toBe(0);
  });

  it("decays prompt cache hit rate to 0% when traffic cadence cannot keep TTL warm", () => {
    // 5-min TTL requires >= 12 req/hr (~8,760 req/mo)
    const lowTraffic = computeEffectiveCacheHitRate(2_000, 5, 0.9);
    expect(lowTraffic.decayedByTtl).toBe(true);
    expect(lowTraffic.effectiveHitRate).toBe(0);

    const highTraffic = computeEffectiveCacheHitRate(50_000, 5, 0.9);
    expect(highTraffic.decayedByTtl).toBe(false);
    expect(highTraffic.effectiveHitRate).toBe(0.9);
  });

  it("gates prompt caching on minCacheTokens and never discounts output tokens", () => {
    const belowMin = calculateWorkloadCost({
      id: "cache-min-test",
      label: "Short Prefix",
      modelId: "anthropic/claude-opus-5.6",
      taskType: "chat",
      qualityPreference: "frontier",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      cachedPrefixTokens: 500, // Opus 5.6 requires >= 2048; Gemini Carbon also >= 2048
      cacheHitRate: 0.9,
      batchableShare: 0,
      allowProviderSwitch: true,
      enableRouting: false,
    });

    expect(belowMin.s3CachingMonthlyUsd).toBe(0);
    expect(belowMin.cacheGateReason).toContain("minimum");

    const outputOnlyCheck = calculateWorkloadCost({
      id: "output-no-discount",
      label: "Heavy Output",
      modelId: "openai/gpt-6-luna",
      taskType: "chat",
      qualityPreference: "cheapest",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 10_000,
      cachedPrefixTokens: 2_000,
      cacheHitRate: 1.0,
      batchableShare: 0,
      allowProviderSwitch: false,
      enableRouting: false,
    });

    // Output cost alone is 100k * 10k / 1M * $0.50 = $500; c3 must never fall below output cost
    expect(outputOnlyCheck.c3AfterCachingMonthlyUsd).toBeGreaterThanOrEqual(500);
  });

  it("models DeepSeek off-peak pricing instead of a fake Batch API and stacks with cache", () => {
    const result = calculateWorkloadCost({
      id: "deepseek-offpeak",
      label: "DeepSeek Nightly Job",
      modelId: "deepseek/deepseek-v4-pro",
      taskType: "summarization",
      qualityPreference: "balanced",
      requestsPerMonth: 100_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 500,
      cachedPrefixTokens: 2_000,
      cacheHitRate: 0.8,
      batchableShare: 1.0,
      allowProviderSwitch: false,
      enableRouting: false,
    });

    expect(result.batchMode).toBe("off-peak");
    expect(result.s3CachingMonthlyUsd).toBeGreaterThan(0);
    expect(result.s4BatchMonthlyUsd).toBeGreaterThan(0);
    expect(result.c4SelfServeMonthlyUsd).toBeCloseTo(
      result.c3AfterCachingMonthlyUsd * 0.5,
      9,
    );
    expect(result.reconciliationDiffUsd).toBeLessThan(EPSILON);
  });

  it("does not stack cache and batch for OpenAI (uses min(cache, batch))", () => {
    const result = calculateWorkloadCost({
      id: "openai-no-stack",
      label: "OpenAI Non-Stacking",
      modelId: "openai/gpt-6-luna",
      taskType: "summarization",
      qualityPreference: "cheapest",
      requestsPerMonth: 200_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 400,
      cachedPrefixTokens: 2_500,
      cacheHitRate: 0.9,
      batchableShare: 1.0,
      allowProviderSwitch: false,
      enableRouting: false,
    });

    const raw = result.c0BaselineMonthlyUsd;
    const batchOnly = raw * 0.5;
    expect(result.c4SelfServeMonthlyUsd).toBeCloseTo(
      Math.min(result.c3AfterCachingMonthlyUsd, batchOnly),
      9,
    );
  });

  it("classifies spendTierCta honestly based on totalSavingsMonthlyUsd thresholds", () => {
    const startup = calculateAuditCost(DEFAULT_STARTUP_WORKLOADS);
    expect(startup.totalSavingsMonthlyUsd).toBeGreaterThan(1_000);
    expect(startup.spendTierCta).toBe("meterline_high");

    const lean = calculateAuditCost(DEFAULT_LEAN_WORKLOADS);
    expect(lean.totalSavingsMonthlyUsd).toBeLessThan(50);
    expect(lean.spendTierCta).toBe("lean_stack");

    // High baseline spend (>$50/mo) but low total savings (<$50/mo) must get lean_stack
    const moderateSpendLowSavings = calculateAuditCost([
      {
        id: "low-savings-moderate-spend",
        label: "Already Efficient Moderate Workload",
        modelId: "openai/gpt-6.3-astra",
        taskType: "chat",
        qualityPreference: "frontier",
        requestsPerMonth: 6_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 500,
        cachedPrefixTokens: 0,
        cacheHitRate: 0,
        batchableShare: 0,
        allowProviderSwitch: false,
        enableRouting: false,
      },
    ]);
    expect(moderateSpendLowSavings.c0BaselineMonthlyUsd).toBeCloseTo(210, 9);
    expect(moderateSpendLowSavings.totalSavingsMonthlyUsd).toBeCloseTo(42, 9);
    expect(moderateSpendLowSavings.reconciliationDiffUsd).toBeLessThan(EPSILON);
    expect(moderateSpendLowSavings.spendTierCta).toBe("lean_stack");

    // High baseline spend (>$1,000/mo) with <=$1,000/mo savings must NOT get meterline_high
    const highSpendModerateSavings = calculateAuditCost([
      {
        id: "moderate-savings-high-spend",
        label: "Already Efficient High-Spend Workload",
        modelId: "openai/gpt-6.3-astra",
        taskType: "chat",
        qualityPreference: "frontier",
        requestsPerMonth: 40_000,
        avgInputTokens: 1_000,
        avgOutputTokens: 500,
        cachedPrefixTokens: 0,
        cacheHitRate: 0,
        batchableShare: 0,
        allowProviderSwitch: false,
        enableRouting: false,
      },
    ]);
    expect(highSpendModerateSavings.c0BaselineMonthlyUsd).toBeCloseTo(1_400, 9);
    expect(highSpendModerateSavings.totalSavingsMonthlyUsd).toBeCloseTo(280, 9);
    expect(highSpendModerateSavings.reconciliationDiffUsd).toBeLessThan(EPSILON);
    expect(highSpendModerateSavings.spendTierCta).toBe("standard");
  });
});
