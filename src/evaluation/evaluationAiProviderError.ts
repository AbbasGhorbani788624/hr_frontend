import {
  formatAssignmentAiFormResponseForDisplay,
  isAssignmentAiFormResponseContent,
} from "./evaluationAssignmentAiComposerGate";
import { isFinalEvaluationAnalysisFailureContent } from "./evaluationFinalEvaluationTimeline";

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

/** پیام‌های قدیمی خطای تحلیل نهایی گاهی footer انتشار اشتباه داشتند. */
export function stripMisleadingPublishedFooterFromFailure(
  content: string | null | undefined,
): string {
  const raw = String(content ?? "");
  if (!isFinalEvaluationAnalysisFailureContent(raw)) {
    return raw;
  }
  return raw
    .split("\n")
    .filter(
      (line) =>
        !line.includes(
          "نتیجهٔ رسمی ارزیابی برای ارزیابی‌شونده منتشر شد",
        ),
    )
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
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
  if (senderRole === "AI" && isFinalEvaluationAnalysisFailureContent(content)) {
    return stripMisleadingPublishedFooterFromFailure(content);
  }
  if (senderRole !== "AI" && isAssignmentAiFormResponseContent(content)) {
    return formatAssignmentAiFormResponseForDisplay(content);
  }
  return String(content ?? "");
}