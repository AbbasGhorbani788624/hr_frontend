import type { EvaluationAssignmentDetail } from "./api";

export function isDuringPhaseAiChatOpen(
  assignment: Pick<
    EvaluationAssignmentDetail,
    "status" | "currentPhase" | "phaseOverdue" | "phaseTimeline"
  >,
) {
  if (assignment.status !== "ACTIVE" || assignment.currentPhase !== "DURING") {
    return false;
  }
  if (assignment.phaseOverdue) {
    return false;
  }
  const during = assignment.phaseTimeline?.find((p) => p.phase === "DURING");
  if (during?.status === "EXPIRED") {
    return false;
  }
  return true;
}

export function isFinalPhaseAiChatOpen(
  assignment: Pick<
    EvaluationAssignmentDetail,
    "status" | "currentPhase" | "phaseOverdue" | "phaseTimeline"
  >,
) {
  if (assignment.status !== "ACTIVE" || assignment.currentPhase !== "FINAL") {
    return false;
  }
  if (assignment.phaseOverdue) {
    return false;
  }
  const finalPhase = assignment.phaseTimeline?.find((p) => p.phase === "FINAL");
  if (finalPhase?.status === "EXPIRED") {
    return false;
  }
  return true;
}