import { developmentPlanHref } from "../development-plan/developmentPlanRoutes";

export function participationDevelopmentPlanHref(assignmentId: string): string {
  return developmentPlanHref(assignmentId, "participation");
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