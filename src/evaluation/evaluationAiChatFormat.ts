export function formatEvaluationAiMessageTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function selfAssessmentStatusLabel(
  status: string | undefined,
): string {
  switch (status) {
    case "NOT_STARTED":
      return "شروع نشده";
    case "DRAFT":
      return "پیش‌نویس";
    case "SUBMITTED":
      return "ارسال‌شده";
    case "ANALYZED":
      return "تحلیل‌شده";
    default:
      return "نامشخص";
  }
}