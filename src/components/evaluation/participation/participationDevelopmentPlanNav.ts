export function participationDevelopmentPlanHref(assignmentId: string): string {
  return `/evaluation/participation/assignments/${encodeURIComponent(assignmentId)}/development-plan?from=participation`;
}

export function isDevelopmentPlanParticipationAction(
  nextAction: string | undefined,
): boolean {
  return (
    nextAction === "REQUEST_DEVELOPMENT_PLAN" ||
    nextAction === "REQUEST_DEVELOPMENT_ACTIONS" ||
    nextAction === "CONTINUE_DEVELOPMENT_PLAN" ||
    nextAction === "UPDATE_DEVELOPMENT_PROGRESS" ||
    nextAction === "VIEW_DEVELOPMENT_PLAN"
  );
}