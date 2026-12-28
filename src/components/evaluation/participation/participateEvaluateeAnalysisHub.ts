import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import { participationAssignmentKartableSearchText } from "../../../evaluation/evaluationParticipationDisplay";

/** تخصیص‌های ارزیابی‌شونده با خودارزیابی شروع‌شده یا فراتر */
export function filterEvaluateeSelfAssessmentHub(
  assignments: EvaluationParticipationAssignment[],
): EvaluationParticipationAssignment[] {
  return assignments.filter(
    (item) =>
      item.participationRole === "EVALUATEE" &&
      item.selfAssessmentDisplayStatus != null &&
      item.selfAssessmentDisplayStatus !== "NOT_STARTED",
  );
}

export function countAnalyzedSelfAssessments(
  items: EvaluationParticipationAssignment[],
): number {
  return items.filter((item) => item.selfAssessmentDisplayStatus === "ANALYZED")
    .length;
}

/** منتشرشده یا در انتظار تحلیل/انتشار پس از ارسال فرم نهایی */
export function filterEvaluateeFinalAnalysisHub(
  assignments: EvaluationParticipationAssignment[],
): EvaluationParticipationAssignment[] {
  return assignments.filter((item) => {
    if (item.participationRole !== "EVALUATEE") {
      return false;
    }
    if (item.resultPublishedAt) {
      return true;
    }
    return item.finalFormStatus === "SUBMITTED";
  });
}

export function evaluateeAssignmentEvaluatorLine(
  assignment: EvaluationParticipationAssignment,
): string {
  return (
    assignment.evaluatorEmployee?.name ??
    assignment.evaluatorExternal?.displayName ??
    "ارزیاب نامشخص"
  );
}

export function evaluateeAssignmentCycleLine(
  assignment: EvaluationParticipationAssignment,
): string {
  const name = assignment.cycle?.name ?? "دوره مدیریت عملکرد";
  const num = assignment.cycle?.cycleNumber;
  return num != null ? `${name} · دوره ${num}` : name;
}

export type SelfAssessmentHubFilter = "ALL" | "ANALYZED" | "IN_PROGRESS";

export type FinalAnalysisHubFilter = "ALL" | "PUBLISHED" | "WAITING";

export function searchEvaluateeHubAssignments(
  assignments: EvaluationParticipationAssignment[],
  query: string,
): EvaluationParticipationAssignment[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return assignments;
  }
  return assignments.filter((item) =>
    participationAssignmentKartableSearchText(item).includes(normalized),
  );
}

export function applySelfAssessmentHubFilter(
  assignments: EvaluationParticipationAssignment[],
  filter: SelfAssessmentHubFilter,
): EvaluationParticipationAssignment[] {
  if (filter === "ALL") {
    return assignments;
  }
  if (filter === "ANALYZED") {
    return assignments.filter(
      (item) => item.selfAssessmentDisplayStatus === "ANALYZED",
    );
  }
  return assignments.filter(
    (item) =>
      item.selfAssessmentDisplayStatus === "DRAFT" ||
      item.selfAssessmentDisplayStatus === "SUBMITTED",
  );
}

export function applyFinalAnalysisHubFilter(
  assignments: EvaluationParticipationAssignment[],
  filter: FinalAnalysisHubFilter,
): EvaluationParticipationAssignment[] {
  if (filter === "ALL") {
    return assignments;
  }
  if (filter === "PUBLISHED") {
    return assignments.filter((item) => Boolean(item.resultPublishedAt));
  }
  return assignments.filter(
    (item) => !item.resultPublishedAt && item.finalFormStatus === "SUBMITTED",
  );
}