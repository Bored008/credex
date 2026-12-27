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
    <div className="space-y-10">
      <section aria-label="Workload intake">
        <IntakeBox onApplyWorkloads={handleApplyFromIntake} />
      </section>

      {lastInferredCount > 0 && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-[var(--amber-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--amber)]"
        >
          <p>
            Applied extracted workloads with{" "}
            <strong className="font-semibold tabular-nums">
              {lastInferredCount}
            </strong>{" "}
            inferred {lastInferredCount === 1 ? "field" : "fields"}. Review the
            numbers below before sharing this report.
          </p>
        </div>
      )}

      <section aria-label="Workload editor">
        <WorkloadForm
          workloads={workloads}
          onChange={(next) => {
            setWorkloads(next);
            setLastInferredCount(0);
          }}
        />
      </section>

      <section
        id="results"
        aria-label="Audit results"
        className="scroll-mt-20"
      >
        <ResultsView
          audit={audit}
          onOpenSaveModal={() => setSaveOpen(true)}
        />
      </section>

      <SaveReportModal
        isOpen={saveOpen}
        onClose={() => setSaveOpen(false)}
        workloads={workloads}
      />
    </div>
  );
}
