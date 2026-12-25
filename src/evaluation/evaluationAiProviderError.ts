import {
  formatAssignmentAiFormResponseForDisplay,
  isAssignmentAiFormResponseContent,
} from "./evaluationAssignmentAiComposerGate";

/** Must match backend `evaluation-assignment-ai-provider-error-copy.js`. */
export const EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_USER_MESSAGE =
  "دریافت پاسخ از هوش مصنوعی با خطا مواجه شد. پیام شما ذخیره شده است؛ لطفاً بعداً دوباره تلاش کنید.";

/** Short label in bubble header area; full explanation in timeline provider-error panel */
export const EVALUATION_ASSIGNMENT_AI_PROVIDER_ERROR_DISPLAY =
  "پاسخ سرویس هوش مصنوعی کامل نبود. این از سمت شما نیست؛ می‌توانید دوباره تلاش کنید.";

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
  if (senderRole !== "AI" && isAssignmentAiFormResponseContent(content)) {
    return formatAssignmentAiFormResponseForDisplay(content);
  }
  return String(content ?? "");
}