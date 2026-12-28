import type { EvaluationParticipationAssignment } from "./api";
import {
  isParticipationTerminalStatus,
  resolveParticipationAction,
  splitActiveParticipationByBucket,
  type ParticipationPolicyAssignment,
  type ParticipationPolicyLens,
} from "./participationActionPolicy";

export type {
  ParticipationGoalsFields,
  ParticipationPolicyAssignment,
  ParticipationPolicyEnrichment,
} from "./participationActionPolicy";

export { isAdminGoalsApprovalPending } from "./participationActionPolicy";

export function isParticipationArchiveStatus(status: string | undefined) {
  return isParticipationTerminalStatus(status);
}

export function partitionParticipationAssignments(
  assignments: EvaluationParticipationAssignment[],
  participationRole: "EVALUATEE" | "EVALUATOR",
) {
  const forRole = assignments.filter(
    (item) => item.participationRole === participationRole,
  );
  const active = forRole.filter(
    (item) => !isParticipationArchiveStatus(item.status),
  );
  const archives = forRole.filter((item) =>
    isParticipationArchiveStatus(item.status),
  );
  return { active, archives };
}

export function lensForParticipationRole(
  participationRole: "EVALUATEE" | "EVALUATOR",
): ParticipationPolicyLens {
  return participationRole === "EVALUATEE" ? "evaluatee" : "evaluator";
}

export function splitActiveByTracking(
  active: ParticipationPolicyAssignment[],
  lens: "evaluatee" | "evaluator",
) {
  return splitActiveParticipationByBucket(active, lens);
}

/** تخصیص‌های COMPLETED با کار باز (نتیجه / برنامه توسعه) در «کارهای من». */
export function participationAssignmentsForWorkTab(
  assignments: EvaluationParticipationAssignment[],
  lens: "evaluatee" | "evaluator",
): EvaluationParticipationAssignment[] {
  const role = lens === "evaluatee" ? "EVALUATEE" : "EVALUATOR";
  const { active, archives } = partitionParticipationAssignments(
    assignments,
    role,
  );
  const actionableCompleted = archives.filter((assignment) => {
    if (assignment.status !== "COMPLETED") {
      return false;
    }
    const state = resolveParticipationAction(assignment, lens);
    return (
      state.actionBucket === "ACTION_REQUIRED" ||
      state.actionBucket === "WAITING"
    );
  });
  return [...active, ...actionableCompleted];
}

/** @deprecated Use resolveParticipationAction + hintFa */
export function classifyParticipationTracking(
  assignment: ParticipationPolicyAssignment,
  lens: "evaluatee" | "evaluator",
) {
  const state = resolveParticipationAction(assignment, lens);
  const bucket = state.actionBucket === "ACTION_REQUIRED" ? "action" : "waiting";
  return { bucket, hint: state.hintFa };
}