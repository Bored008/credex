export type TaskType =
  | "chat"
  | "classification"
  | "summarization"
  | "code"
  | "rag"
  | "agentic";

export type QualityPreference = "frontier" | "balanced" | "cheapest";

export type QualityTier = 1 | 2 | 3;

export interface TaskBenchmarkInfo {
  id: TaskType;
  label: string;
  description: string;
  /** Minimum tier allowed when user picks "cheapest that works" */
  safetyFloorTier: QualityTier;
  /** Share of traffic assumed safe to route to a cheaper model (0..1) */
  routingEasyShare: number;
  /** Rule-based router ($0) vs lightweight classifier cost assumption */
  routingMethod: "rule-based" | "classifier";
  classifierCostPer1kReqUsd: number;
  benchmarks: ReadonlyArray<{
    name: string;
    url: string;
  }>;
  rationale: string;
}

export const TASK_BENCHMARKS: Record<TaskType, TaskBenchmarkInfo> = {
  chat: {
    id: "chat",
    label: "Chat & Support",
    description: "Conversational assistants, customer support, and Q&A.",
    safetyFloorTier: 1,
    routingEasyShare: 0.65,
    routingMethod: "rule-based",
    classifierCostPer1kReqUsd: 0,
    benchmarks: [
      { name: "Arena AI", url: "https://arena.ai" },
      { name: "Artificial Analysis", url: "https://artificialanalysis.ai" },
    ],
    rationale:
      "FAQ lookups, greetings, and simple follow-ups route cleanly via intent rules to Tier 1 models without harming perceived quality.",
  },
  classification: {
    id: "classification",
    label: "Classification & Extraction",
    description: "Structured JSON extraction, tagging, triage, and moderation.",
    safetyFloorTier: 1,
    routingEasyShare: 0.8,
    routingMethod: "rule-based",
    classifierCostPer1kReqUsd: 0,
    benchmarks: [
      { name: "LiveBench", url: "https://livebench.ai" },
      { name: "Artificial Analysis", url: "https://artificialanalysis.ai" },
    ],
    rationale:
      "Narrow schema tasks rarely require frontier reasoning; small models match accuracy on deterministic extraction with strict JSON validation.",
  },
  summarization: {
    id: "summarization",
    label: "Summarization",
    description: "Meeting notes, ticket digests, and document condensation.",
    safetyFloorTier: 1,
    routingEasyShare: 0.7,
    routingMethod: "rule-based",
    classifierCostPer1kReqUsd: 0,
    benchmarks: [
      {
        name: "Vectara Hallucination Leaderboard",
        url: "https://huggingface.co/spaces/vectara/leaderboard",
      },
      { name: "Artificial Analysis", url: "https://artificialanalysis.ai" },
    ],
    rationale:
      "Input length and document structure allow simple rule-based routing to fast low-cost models while keeping faithfulness checks on long docs.",
  },
  code: {
    id: "code",
    label: "Code Generation",
    description: "PR reviews, refactoring, code synthesis, and debugging.",
    safetyFloorTier: 2,
    routingEasyShare: 0.45,
    routingMethod: "classifier",
    classifierCostPer1kReqUsd: 0.08,
    benchmarks: [
      { name: "SWE-bench Verified", url: "https://www.swebench.com" },
      { name: "LiveBench", url: "https://livebench.ai" },
    ],
    rationale:
      "Safety floor is Tier 2 because Tier 1 models show steep regression rates on multi-file edits and edge-case debugging.",
  },
  rag: {
    id: "rag",
    label: "RAG & Long-Context Q&A",
    description: "Grounded answering over retrieved chunks or large corpora.",
    safetyFloorTier: 1,
    routingEasyShare: 0.55,
    routingMethod: "classifier",
    classifierCostPer1kReqUsd: 0.05,
    benchmarks: [
      { name: "NVIDIA RULER", url: "https://github.com/NVIDIA/RULER" },
      {
        name: "Vectara Hallucination Leaderboard",
        url: "https://huggingface.co/spaces/vectara/leaderboard",
      },
    ],
    rationale:
      "Single-hop lookups can route to Tier 1 models; multi-hop synthesis requires stronger instruction following and citation faithfulness.",
  },
  agentic: {
    id: "agentic",
    label: "Agentic & Multi-Step",
    description: "Tool-calling workflows, planning loops, and autonomous tasks.",
    safetyFloorTier: 2,
    routingEasyShare: 0.35,
    routingMethod: "classifier",
    classifierCostPer1kReqUsd: 0.1,
    benchmarks: [
      { name: "τ-bench", url: "https://taubench.com" },
      {
        name: "BFCL (Berkeley Function Calling)",
        url: "https://gorilla.cs.berkeley.edu/leaderboard.html",
      },
    ],
    rationale:
      "Safety floor is Tier 2 because compounding tool-call errors in multi-step loops quickly erase any token-price savings.",
  },
};

export const TASK_TYPE_LIST: readonly TaskBenchmarkInfo[] = Object.values(
  TASK_BENCHMARKS,
);

/**
 * Resolve the minimum acceptable quality tier given the task's safety floor
 * and the user's quality preference.
 */
export function resolveMinQualityTier(
  taskType: TaskType,
  preference: QualityPreference,
): QualityTier {
  const floor = TASK_BENCHMARKS[taskType].safetyFloorTier;
  if (preference === "frontier") return 3;
  if (preference === "balanced") return Math.max(2, floor) as QualityTier;
  return floor;
}
