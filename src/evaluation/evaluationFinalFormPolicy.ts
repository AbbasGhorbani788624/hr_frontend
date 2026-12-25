import type { EvaluationAssignment } from "./api";

export const UNIT_DELEGATED_ASSIGNMENT_SOURCE = "UNIT_DELEGATED";

export function isUnitDelegatedTopDownAssignment(
  assignment: Pick<EvaluationAssignment, "relationship" | "orgSnapshot">,
): boolean {
  return (
    assignment.relationship === "TOP_DOWN" &&
    assignment.orgSnapshot?.assignmentSource === UNIT_DELEGATED_ASSIGNMENT_SOURCE
  );
}

export function usesGoalDerivedFinalChat(
  assignment: Pick<
    EvaluationAssignment,
    "relationship" | "orgSnapshot" | "evaluatorEmployeeId"
  >,
): boolean {
  return (
    assignment.relationship === "TOP_DOWN" &&
    Boolean(assignment.evaluatorEmployeeId)
  );
}

export type FinalFormSubmitterRole = "EVALUATEE" | "EVALUATOR";

export function getFinalFormSubmitterRole(
  assignment: Pick<EvaluationAssignment, "relationship" | "orgSnapshot">,
): FinalFormSubmitterRole {
  if (assignment.relationship === "TOP_DOWN") {
    return assignment.evaluatorEmployeeId ? "EVALUATOR" : "EVALUATEE";
  }
  return "EVALUATOR";
}

export function resolveFinalChatPosterRole(
  assignment: Pick<
    EvaluationAssignment,
    "relationship" | "orgSnapshot" | "evaluatorEmployeeId"
  >,
  options: { isEvaluatee: boolean; isEvaluator: boolean },
): "EVALUATEE" | "EVALUATOR" | null {
  if (!usesGoalDerivedFinalChat(assignment)) {
    return null;
  }
  const submitter = getFinalFormSubmitterRole(assignment);
  if (submitter === "EVALUATEE" && options.isEvaluatee) {
    return "EVALUATEE";
  }
  if (submitter === "EVALUATOR" && options.isEvaluator) {
    return "EVALUATOR";
  }
  return null;
}