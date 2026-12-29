const ACTION_REQUIRED_NOTIFICATION_TYPES = new Set([
  "EVALUATION_GOALS_APPROVAL_PENDING",
  "EVALUATION_GOALS_SUBMITTED_FOR_AGREEMENT",
  "EVALUATION_DEADLINE_REMINDER",
  "EVALUATION_GOALS_ADMIN_APPROVAL_PENDING",
]);

export function isActionRequiredNotification(
  notificationType: string | null | undefined,
): boolean {
  return (
    notificationType != null &&
    ACTION_REQUIRED_NOTIFICATION_TYPES.has(notificationType)
  );
}