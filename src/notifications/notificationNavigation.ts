import type { AppNotification } from "./api";

export function resolveNotificationPath(
  notification: Pick<AppNotification, "referenceType" | "referenceId">,
): string | null {
  const refId = notification.referenceId;
  if (!refId) {
    return null;
  }
  if (notification.referenceType === "EVALUATION_ASSIGNMENT") {
    return `/evaluation/assignments/${refId}`;
  }
  if (notification.referenceType === "EVALUATION_CYCLE") {
    return "/evaluation";
  }
  return null;
}