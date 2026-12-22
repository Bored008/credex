"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_STARTUP_WORKLOADS,
  StoredWorkloadsV1Schema,
  type InferredFieldEntry,
  type WorkloadLine,
} from "@/lib/schema";
import { calculateAuditCost } from "@/lib/cost-engine";
import { IntakeBox } from "@/components/IntakeBox";
import { WorkloadForm } from "@/components/WorkloadForm";
import { ResultsView } from "@/components/ResultsView";
import { SaveReportModal } from "@/components/SaveReportModal";

const STORAGE_KEY = "llmleaks:workloads:v1";

export function OptimizerApp() {
  const [workloads, setWorkloads] = useState<WorkloadLine[]>(
    DEFAULT_STARTUP_WORKLOADS,
  );
  const [hydrated, setHydrated] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [lastInferredCount, setLastInferredCount] = useState(0);

  // Load persisted workloads from localStorage (validated via shared Zod schema)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = StoredWorkloadsV1Schema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          setWorkloads(parsed.data.workloads);
        }
      }
    } catch {
      // Ignore corrupt localStorage entries and stick with defaults
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          updatedAt: new Date().toISOString(),
          workloads,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [workloads, hydrated]);

  const audit = useMemo(() => calculateAuditCost(workloads), [workloads]);

  function handleApplyFromIntake(
    nextWorkloads: WorkloadLine[],
    inferredFields: InferredFieldEntry[],
  ) {
    setWorkloads(nextWorkloads);
    setLastInferredCount(inferredFields.length);
  }

  return (
    <div className="space-y-8">
      <IntakeBox onApplyWorkloads={handleApplyFromIntake} />

      {lastInferredCount > 0 && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          Applied AI-extracted workloads with{" "}
          <strong>{lastInferredCount}</strong> inferred field(s). Double-check
          numbers below before sharing.
        </div>
      )}

      <WorkloadForm
        workloads={workloads}
        onChange={(next) => {
          setWorkloads(next);
          setLastInferredCount(0);
        }}
      />

      <ResultsView
        audit={audit}
        onOpenSaveModal={() => setSaveOpen(true)}
      />

      <SaveReportModal
        isOpen={saveOpen}
        onClose={() => setSaveOpen(false)}
        workloads={workloads}
      />
    </div>
  );
}
