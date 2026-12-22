import { z } from "zod";
import { MODEL_IDS } from "@/data/models";

export const TaskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarization",
  "code",
  "rag",
  "agentic",
]);

export const QualityPreferenceSchema = z.enum([
  "frontier",
  "balanced",
  "cheapest",
]);

export const ModelIdSchema = z.enum(MODEL_IDS);

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().trim().min(1).max(80),
  modelId: ModelIdSchema,
  taskType: TaskTypeSchema,
  qualityPreference: QualityPreferenceSchema,
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(1).max(500_000),
  /** Shared system prompt / prefix tokens eligible for caching */
  cachedPrefixTokens: z.number().finite().min(0).max(2_000_000).default(0),
  /** Expected cache hit rate (0..1) if traffic cadence sustains the TTL */
  cacheHitRate: z.number().finite().min(0).max(1).default(0),
  /** Fraction of traffic that can tolerate async batch or off-peak scheduling (0..1) */
  batchableShare: z.number().finite().min(0).max(1).default(0),
  /** Whether the user is open to cross-provider model switching */
  allowProviderSwitch: z.boolean().default(true),
  /** Whether the user wants smart routing between a primary and lighter model */
  enableRouting: z.boolean().default(true),
}).refine((w) => w.cachedPrefixTokens <= w.avgInputTokens, {
  message: "cachedPrefixTokens cannot exceed avgInputTokens.",
  path: ["cachedPrefixTokens"],
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadListSchema = z
  .array(WorkloadLineSchema)
  .min(1, "Add at least one workload line")
  .max(20, "Maximum 20 workload lines per audit");

export const StoredWorkloadsV1Schema = z.object({
  version: z.literal(1),
  updatedAt: z.string().optional(),
  workloads: WorkloadListSchema,
});

export const INTAKE_TEXT_MAX_CHARS = 2000;

export const ParseWorkloadRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(10, "Describe your workload in at least 10 characters.")
    .max(
      INTAKE_TEXT_MAX_CHARS,
      `Keep your description under ${INTAKE_TEXT_MAX_CHARS} characters.`,
    ),
});

export const InferredFieldEntrySchema = z.object({
  workloadIndex: z.number().int().min(0),
  field: z.string().min(1),
  reason: z.string().min(1).max(200),
});

export const IntakeResponseSchema = z.object({
  workloads: WorkloadListSchema,
  inferredFields: z.array(InferredFieldEntrySchema).default([]),
  assumptions: z.array(z.string().max(240)).max(8).default([]),
});

export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;
export type InferredFieldEntry = z.infer<typeof InferredFieldEntrySchema>;

export const SpendBandSchema = z.enum([
  "under_50",
  "50_to_500",
  "500_to_1000",
  "1000_to_5000",
  "5000_to_50000",
  "over_50000",
]);

export const LeadPayloadSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(180),
  company: z.string().trim().max(120).optional().or(z.literal("")),
  role: z.string().trim().max(80).optional().or(z.literal("")),
  spendBand: SpendBandSchema.optional(),
});

export type LeadPayload = z.infer<typeof LeadPayloadSchema>;

export const SaveReportPayloadSchema = z.object({
  workloads: WorkloadListSchema,
  lead: LeadPayloadSchema.optional(),
});

export type SaveReportPayload = z.infer<typeof SaveReportPayloadSchema>;

/**
 * PII-free public payload persisted in the `reports` table and rendered on /r/[slug].
 */
export const PublicReportSchema = z.object({
  slug: z.string().min(6).max(32),
  createdAt: z.string(),
  workloads: WorkloadListSchema,
});

export type PublicReport = z.infer<typeof PublicReportSchema>;

export const DEFAULT_STARTUP_WORKLOADS: WorkloadLine[] = [
  {
    id: "wl-support-chat",
    label: "Customer Support Chat",
    modelId: "anthropic/claude-sonnet-5.6",
    taskType: "chat",
    qualityPreference: "balanced",
    requestsPerMonth: 180_000,
    avgInputTokens: 2_800,
    avgOutputTokens: 380,
    cachedPrefixTokens: 1_800,
    cacheHitRate: 0.75,
    batchableShare: 0.0,
    allowProviderSwitch: true,
    enableRouting: true,
  },
  {
    id: "wl-ticket-triage",
    label: "Nightly Ticket Triage & Extraction",
    modelId: "openai/gpt-6.2-sol",
    taskType: "classification",
    qualityPreference: "cheapest",
    requestsPerMonth: 450_000,
    avgInputTokens: 1_600,
    avgOutputTokens: 160,
    cachedPrefixTokens: 1_200,
    cacheHitRate: 0.85,
    batchableShare: 0.9,
    allowProviderSwitch: true,
    enableRouting: true,
  },
  {
    id: "wl-pr-review",
    label: "Internal Code Review Agent",
    modelId: "openai/gpt-6.3-astra",
    taskType: "code",
    qualityPreference: "frontier",
    requestsPerMonth: 8_000,
    avgInputTokens: 14_000,
    avgOutputTokens: 1_500,
    cachedPrefixTokens: 6_000,
    cacheHitRate: 0.6,
    batchableShare: 0.25,
    allowProviderSwitch: true,
    enableRouting: true,
  },
];

export const DEFAULT_LEAN_WORKLOADS: WorkloadLine[] = [
  {
    id: "wl-indie-summary",
    label: "Indie Newsletter Summarizer",
    modelId: "openai/gpt-6-luna",
    taskType: "summarization",
    qualityPreference: "cheapest",
    requestsPerMonth: 6_000,
    avgInputTokens: 2_000,
    avgOutputTokens: 250,
    cachedPrefixTokens: 400,
    cacheHitRate: 0.3,
    batchableShare: 0.8,
    allowProviderSwitch: true,
    enableRouting: true,
  },
];
