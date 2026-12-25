import type { AssignmentWorkspaceTab } from "../evaluationAssignmentWorkspace";
import { defaultTabForPhase } from "../evaluationAssignmentWorkspace";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";

export function participationAssignmentTab(
  assignment: EvaluationParticipationAssignment,
): AssignmentWorkspaceTab {
  if (
    assignment.status === "COMPLETED" &&
    assignment.participationRole === "EVALUATEE"
  ) {
    return "END";
  }
  if (assignment.status === "CLOSED") {
    return defaultTabForPhase(assignment.failedPhase ?? assignment.currentPhase);
  }
  return defaultTabForPhase(assignment.currentPhase);
}

export function participationAssignmentCta(
  assignment: EvaluationParticipationAssignment,
  tab: AssignmentWorkspaceTab,
): string {
  if (assignment.status === "CLOSED") {
    return "مشاهدهٔ سابقه";
  }
  if (
    assignment.currentPhase === "INITIAL" &&
    (assignment.phaseOverdue ||
      assignment.phaseTimeline?.find((p) => p.phase === "INITIAL")?.status ===
        "EXPIRED")
  ) {
    return "مشاهدهٔ جزئیات";
  }
  if (tab === "END") {
    return assignment.participationRole === "EVALUATEE"
      ? "مشاهدهٔ نتیجه"
      : "ادامه: پایان دوره";
  }
  if (tab === "INITIAL") {
    return assignment.participationRole === "EVALUATEE"
      ? "ادامه: توافق اهداف و خودارزیابی"
      : "ادامه: اهداف و توافق سه‌طرفه";
  }
  if (tab === "DURING") {
    return "ادامه: حین دوره";
  }
  return "ادامهٔ تخصیص";
}