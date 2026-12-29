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
  const merged = [...active, ...actionableCompleted];
  return sortMergedParticipationByRecency(merged);
}

function sortMergedParticipationByRecency(
  assignments: ParticipationPolicyAssignment[],
): ParticipationPolicyAssignment[] {
  return [...assignments].sort((a, b) => {
    const ts = (row: ParticipationPolicyAssignment) => {
      const extended = row as ParticipationPolicyAssignment & {
        updatedAt?: string;
        createdAt?: string;
        closedAt?: string | null;
      };
      const updated = extended.updatedAt ? Date.parse(extended.updatedAt) : 0;
      const created = extended.createdAt ? Date.parse(extended.createdAt) : 0;
      const closed = extended.closedAt ? Date.parse(extended.closedAt) : 0;
      return updated || closed || created || 0;
    };
    return ts(b) - ts(a);
  });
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