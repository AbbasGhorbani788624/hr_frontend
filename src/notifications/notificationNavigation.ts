import type { AppNotification } from "./api";

type AssignmentWorkspaceTab = "INITIAL" | "DURING" | "END";

const INITIAL_NOTIFICATION_TYPES = new Set([
  "EVALUATION_CYCLE_ACTIVATED",
  "EVALUATION_GOALS_APPROVAL_PENDING",
  "EVALUATION_GOALS_ADMIN_APPROVAL_PENDING",
  "EVALUATION_GOALS_APPROVED",
  "EVALUATION_GOALS_SUBMITTED_FOR_AGREEMENT",
  "EVALUATION_ASSIGNMENT_CREATED",
  "EVALUATION_INITIAL_EXPIRED",
  "EVALUATION_ASSIGNMENT_EXPIRED",
  "EVALUATION_DEADLINE_REMINDER",
]);

const DURING_NOTIFICATION_TYPES = new Set([
  "EVALUATION_DURING_PHASE_STARTED",
]);

const END_NOTIFICATION_TYPES = new Set([
  "EVALUATION_RESULT_PUBLISHED",
  "EVALUATION_ASSIGNMENT_COMPLETED",
  "EVALUATION_FINAL_INCOMPLETE",
  "EVALUATION_FINAL_PHASE_STARTED",
]);

export function resolveEvaluationAssignmentTabFromNotification(
  notificationType: string | null | undefined,
): AssignmentWorkspaceTab | null {
  if (!notificationType) {
    return null;
  }
  if (END_NOTIFICATION_TYPES.has(notificationType)) {
    return "END";
  }
  if (DURING_NOTIFICATION_TYPES.has(notificationType)) {
    return "DURING";
  }
  if (INITIAL_NOTIFICATION_TYPES.has(notificationType)) {
    return "INITIAL";
  }
  return null;
}

export function resolveNotificationPath(
  notification: Pick<
    AppNotification,
    "referenceType" | "referenceId" | "notificationType"
  >,
): string | null {
  const refId = notification.referenceId;
  if (!refId) {
    return null;
  }
  if (notification.referenceType === "EVALUATION_ASSIGNMENT") {
    const params = new URLSearchParams();
    const tab = resolveEvaluationAssignmentTabFromNotification(
      notification.notificationType,
    );
    if (tab) {
      params.set("tab", tab);
    }
    params.set("from", "participation");
    const query = params.toString();
    return `/evaluation/assignments/${encodeURIComponent(refId)}${query ? `?${query}` : ""}`;
  }
  if (notification.referenceType === "EVALUATION_CYCLE") {
    return "/evaluation";
  }
  if (notification.referenceType === "EVALUATION_ADMIN_GOALS_APPROVAL_QUEUE") {
    return "/evaluation/participation?view=admin&adminGoals=1";
  }
  return null;
}