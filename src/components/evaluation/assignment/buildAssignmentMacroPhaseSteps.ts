import type { EvaluationAssignment } from "../../../evaluation/api";
import {
  resolveTimelineVisualStatus,
  timelineFromAssignment,
  formatRemainingDuration,
} from "../../../evaluation/evaluationParticipationDisplay";
import {
  defaultTabForPhase,
  isPhaseAtLeast,
  WORKSPACE_TAB_LABELS,
} from "../evaluationAssignmentWorkspace";
import type { WorkspaceProgressStep } from "../EvaluationAssignmentWorkspaceProgress";

const MACRO_PHASES = ["INITIAL", "DURING", "FINAL"] as const;

export function buildAssignmentMacroPhaseSteps(
  assignment: Pick<
    EvaluationAssignment,
  "currentPhase" | "status" | "failedPhase" | "phases" | "phaseTimeline" | "id"
  >,
): WorkspaceProgressStep[] {
  const timeline = timelineFromAssignment(
    assignment as Parameters<typeof timelineFromAssignment>[0],
  );
  const isClosed = assignment.status === "CLOSED";

  return MACRO_PHASES.map((phase) => {
    const item = timeline.find((entry) => entry.phase === phase);
    const visual = item
      ? resolveTimelineVisualStatus(item, assignment.currentPhase)
      : "PENDING";

    let state: WorkspaceProgressStep["state"] = "upcoming";
    if (isClosed) {
      if (assignment.failedPhase === phase) {
        state = "current";
      } else if (visual === "COMPLETED" || visual === "EXPIRED") {
        state = "done";
      } else if (
        assignment.currentPhase &&
        isPhaseAtLeast(assignment.currentPhase, phase) &&
        phase !== assignment.currentPhase
      ) {
        state = "done";
      }
    } else if (assignment.currentPhase === phase) {
      state = "current";
    } else if (
      assignment.currentPhase &&
      isPhaseAtLeast(assignment.currentPhase, phase)
    ) {
      state = "done";
    }

    const hint =
      !isClosed && item && visual === "OPEN" && item.remainingMs != null
        ? `باقی‌مانده: ${formatRemainingDuration(item.remainingMs)}`
        : undefined;

    return {
      id: phase,
      label: WORKSPACE_TAB_LABELS[defaultTabForPhase(phase)],
      state,
      hint,
    };
  });
}