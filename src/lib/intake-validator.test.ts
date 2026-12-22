import { describe, expect, it } from "vitest";
import { validateIntakeOutput } from "@/lib/intake-validator";

describe("intake-validator", () => {
  it("accepts valid structured JSON and preserves inferredFields", () => {
    const valid = JSON.stringify({
      workloads: [
        {
          id: "support-bot",
          label: "Support Bot",
          modelId: "anthropic/claude-sonnet-5.6",
          taskType: "chat",
          qualityPreference: "balanced",
          requestsPerMonth: 120000,
          avgInputTokens: 2500,
          avgOutputTokens: 350,
          cachedPrefixTokens: 1500,
          cacheHitRate: 0.7,
          batchableShare: 0,
          allowProviderSwitch: true,
          enableRouting: true,
        },
      ],
      inferredFields: [
        {
          workloadIndex: 0,
          field: "avgOutputTokens",
          reason: "User did not mention response length; assumed 350 tokens.",
        },
      ],
      assumptions: ["Assumed steady daytime traffic keeping cache warm."],
    });

    const res = validateIntakeOutput(valid);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.workloads).toHaveLength(1);
      expect(res.data.inferredFields[0]?.field).toBe("avgOutputTokens");
    }
  });

  it("strips markdown JSON code fences before validating", () => {
    const fenced = "```json\n" +
      JSON.stringify({
        workloads: [
          {
            id: "extractor",
            label: "Invoice Extractor",
            modelId: "openai/gpt-6-luna",
            taskType: "classification",
            qualityPreference: "cheapest",
            requestsPerMonth: 50000,
            avgInputTokens: 1000,
            avgOutputTokens: 120,
            cachedPrefixTokens: 0,
            cacheHitRate: 0,
            batchableShare: 0.9,
            allowProviderSwitch: true,
            enableRouting: false,
          },
        ],
        inferredFields: [],
        assumptions: [],
      }) +
      "\n```";

    const res = validateIntakeOutput(fenced);
    expect(res.ok).toBe(true);
  });

  it("rejects malformed JSON cleanly without throwing", () => {
    const res = validateIntakeOutput("{not valid json at all");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.toLowerCase()).toContain("malformed json");
    }
  });

  it("rejects unknown modelId and out-of-range numbers", () => {
    const bad = JSON.stringify({
      workloads: [
        {
          id: "bad-wl",
          label: "Bad Model",
          modelId: "fake/gpt-99-turbo",
          taskType: "chat",
          qualityPreference: "balanced",
          requestsPerMonth: -500,
          avgInputTokens: 1000,
          avgOutputTokens: 200,
          cachedPrefixTokens: 0,
          cacheHitRate: 1.5,
          batchableShare: 0,
          allowProviderSwitch: true,
          enableRouting: true,
        },
      ],
      inferredFields: [],
      assumptions: [],
    });

    const res = validateIntakeOutput(bad);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.details && res.details.length).toBeGreaterThan(0);
    }
  });

  it("rejects cachedPrefixTokens greater than avgInputTokens", () => {
    const invalidPrefix = JSON.stringify({
      workloads: [
        {
          id: "bad-prefix",
          label: "Bad Prefix",
          modelId: "openai/gpt-6-luna",
          taskType: "chat",
          qualityPreference: "cheapest",
          requestsPerMonth: 10000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          cachedPrefixTokens: 2000,
          cacheHitRate: 0.8,
          batchableShare: 0,
          allowProviderSwitch: true,
          enableRouting: false,
        },
      ],
      inferredFields: [],
      assumptions: [],
    });

    const res = validateIntakeOutput(invalidPrefix);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.details?.join(" ")).toContain("cachedPrefixTokens");
    }
  });
});
