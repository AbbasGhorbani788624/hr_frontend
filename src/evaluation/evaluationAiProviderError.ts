/** Must match backend `evaluation-assignment-ai-provider-error-copy.js`. */
export const EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_USER_MESSAGE =
  "دریافت پاسخ از هوش مصنوعی با خطا مواجه شد. پیام شما ذخیره شده است؛ لطفاً بعداً دوباره تلاش کنید.";

export const EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_DISPLAY = "خطا";

export function isEvaluationAssignmentAiProviderErrorContent(
  content: string | null | undefined,
): boolean {
  return String(content ?? "").trim() === EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_USER_MESSAGE;
}

export function displayEvaluationAiMessageContent(
  content: string | null | undefined,
  senderRole: string,
): string {
  if (
    senderRole === "AI" &&
    isEvaluationAssignmentAiProviderErrorContent(content)
  ) {
    return EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_DISPLAY;
  }
  return String(content ?? "");
}