import type {
  EvaluationAssignmentDetail,
  EvaluationGoalsAgreementStatus,
} from "./api";

/** ارزیاب، مدیر شرکت و ارزیابی‌شونده تأیید کرده‌اند و اهداف قفل شده‌اند. */
export function arePerformanceGoalsAgreed(
  agreement: EvaluationGoalsAgreementStatus | null | undefined,
): boolean {
  if (!agreement) {
    return false;
  }
  if (
    !agreement.evaluateeGoalsApprovedAt ||
    !agreement.evaluatorGoalsApprovedAt ||
    !agreement.companyAdminGoalsApprovedAt
  ) {
    return false;
  }
  const locked = agreement.goalCounts.LOCKED ?? 0;
  const pending = agreement.goalCounts.PENDING_AGREEMENT ?? 0;
  const draft = agreement.goalCounts.DRAFT ?? 0;
  return locked > 0 && pending === 0 && draft === 0;
}

export function isInitialPhaseEditable(
  assignment: Pick<
    EvaluationAssignmentDetail,
    "status" | "currentPhase" | "phaseOverdue" | "phaseTimeline"
  >,
) {
  if (assignment.status !== "ACTIVE" || assignment.currentPhase !== "INITIAL") {
    return false;
  }
  if (assignment.phaseOverdue) {
    return false;
  }
  const initial = assignment.phaseTimeline?.find((p) => p.phase === "INITIAL");
  if (initial?.status === "EXPIRED") {
    return false;
  }
  return true;
}

export function isInitialPhaseReadOnlyArchive(
  assignment: Pick<
    EvaluationAssignmentDetail,
    "currentPhase" | "status" | "phaseOverdue" | "phaseTimeline"
  >,
) {
  if (assignment.currentPhase !== "INITIAL") {
    return false;
  }
  return !isInitialPhaseEditable(assignment);
}