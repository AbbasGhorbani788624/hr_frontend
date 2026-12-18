export type AssignmentWorkspaceTab =
  | "INITIAL"
  | "DURING"
  | "FINAL"
  | "RESULT";

const PHASE_RANK: Record<"INITIAL" | "DURING" | "FINAL", number> = {
  INITIAL: 0,
  DURING: 1,
  FINAL: 2,
};

export function parseAssignmentWorkspaceTab(
  value: string | null,
): AssignmentWorkspaceTab | null {
  if (
    value === "INITIAL" ||
    value === "DURING" ||
    value === "FINAL" ||
    value === "RESULT"
  ) {
    return value;
  }
  return null;
}

export function defaultTabForPhase(
  phase: "INITIAL" | "DURING" | "FINAL" | null,
): AssignmentWorkspaceTab {
  if (phase === "DURING") return "DURING";
  if (phase === "FINAL") return "FINAL";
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

export const WORKSPACE_TAB_LABELS: Record<AssignmentWorkspaceTab, string> = {
  INITIAL: "اولیه — اهداف",
  DURING: "حین دوره",
  FINAL: "نهایی",
  RESULT: "تحلیل و نتیجه",
};