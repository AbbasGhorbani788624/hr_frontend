export type AssignmentWorkspaceTab = "INITIAL" | "DURING" | "END";

const PHASE_RANK: Record<"INITIAL" | "DURING" | "FINAL", number> = {
  INITIAL: 0,
  DURING: 1,
  FINAL: 2,
};

export function parseAssignmentWorkspaceTab(
  value: string | null,
): AssignmentWorkspaceTab | null {
  if (value === "INITIAL" || value === "DURING" || value === "END") {
    return value;
  }
  if (value === "FINAL" || value === "RESULT") {
    return "END";
  }
  return null;
}

export function defaultTabForPhase(
  phase: "INITIAL" | "DURING" | "FINAL" | null,
): AssignmentWorkspaceTab {
  if (phase === "DURING") return "DURING";
  if (phase === "FINAL") return "END";
  return "INITIAL";
}

export function isPhaseAtLeast(
  current: "INITIAL" | "DURING" | "FINAL" | null,
  required: "INITIAL" | "DURING" | "FINAL",
): boolean {
  if (!current) {
    return required === "INITIAL";
  }
  return PHASE_RANK[current] >= PHASE_RANK[required];
}

const TAB_RANK: Record<AssignmentWorkspaceTab, number> = {
  INITIAL: 0,
  DURING: 1,
  END: 2,
};

/**
 * آیا تب قابل انتخاب است: همهٔ فازهای جاری و گذشته (نه فازهای آینده).
 * مثلاً در «حین دوره» تب «آغاز دوره» برای مرور سوابق باز است.
 */
export function isWorkspaceTabReachable(
  tab: AssignmentWorkspaceTab,
  currentPhase: "INITIAL" | "DURING" | "FINAL" | null,
  enableAllPhases = false,
): boolean {
  if (enableAllPhases) {
    return true;
  }
  if (!currentPhase) {
    return tab === "INITIAL";
  }
  return TAB_RANK[tab] <= PHASE_RANK[currentPhase];
}

export const WORKSPACE_TAB_LABELS: Record<AssignmentWorkspaceTab, string> = {
  INITIAL: "آغاز دوره",
  DURING: "حین دوره",
  END: "پایان دوره",
};

export function assignmentWorkspaceHref(
  assignmentId: string,
  phase: "INITIAL" | "DURING" | "FINAL",
): string {
  const tab = defaultTabForPhase(phase);
  return `/evaluation/assignments/${encodeURIComponent(assignmentId)}?tab=${tab}`;
}

export function isTimelinePhaseNavigable(
  visualStatus: "PENDING" | "OPEN" | "COMPLETED" | "EXPIRED",
): boolean {
  return visualStatus !== "PENDING";
}