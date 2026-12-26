import type { EvaluationAssignment } from "./api";

export type AssignmentPhaseKind = "INITIAL" | "DURING" | "FINAL";

const PHASE_ORDER: AssignmentPhaseKind[] = ["INITIAL", "DURING", "FINAL"];

const PHASE_LABEL_FA: Record<AssignmentPhaseKind, string> = {
  INITIAL: "مرحله آغاز دوره",
  DURING: "مرحله حین دوره",
  FINAL: "مرحله پایان دوره",
};

export type PhaseBoundary = {
  phase: AssignmentPhaseKind;
  label: string;
  /** اولین پیام‌هایی که createdAt >= opensAt این فاز هستند، بعد از مرز قبلی */
  opensAtMs: number;
};

/**
 * مرز مراحل از opensAt فازهای تخصیص (بدون migration روی پیام).
 */
export function buildAssignmentPhaseBoundaries(
  assignment: Pick<EvaluationAssignment, "phases" | "phaseTimeline">,
): PhaseBoundary[] {
  const source =
    assignment.phases?.length
      ? assignment.phases
      : assignment.phaseTimeline?.map((item) => ({
          phase: item.phase,
          opensAt: item.opensAt,
        })) ?? [];

  const byPhase = new Map<AssignmentPhaseKind, number>();
  for (const row of source) {
    const phase = row.phase as AssignmentPhaseKind;
    if (!PHASE_ORDER.includes(phase)) continue;
    const ms = new Date(String(row.opensAt)).getTime();
    if (!Number.isNaN(ms)) {
      byPhase.set(phase, ms);
    }
  }

  return PHASE_ORDER.filter((p) => byPhase.has(p)).map((phase) => ({
    phase,
    label: PHASE_LABEL_FA[phase],
    opensAtMs: byPhase.get(phase) as number,
  }));
}

export function phaseForMessageCreatedAt(
  boundaries: PhaseBoundary[],
  createdAt: string,
): AssignmentPhaseKind | null {
  const ms = new Date(createdAt).getTime();
  if (Number.isNaN(ms) || boundaries.length === 0) {
    return null;
  }
  let active: AssignmentPhaseKind | null = null;
  for (const boundary of boundaries) {
    if (ms >= boundary.opensAtMs) {
      active = boundary.phase;
    }
  }
  return active;
}