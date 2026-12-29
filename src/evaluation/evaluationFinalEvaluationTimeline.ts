import type { EvaluationAssignmentAiMessage } from "./api";

/** Must match backend `evaluation-final-result-chat.service.js`. */
export const FINAL_EVALUATION_ANALYSIS_FAILURE_SIGNAL =
  "تحلیل و انتشار نتیجه در این لحظه انجام نشد";

export function isFinalEvaluationAnalysisFailureContent(
  content: string | null | undefined,
): boolean {
  return String(content ?? "").includes(FINAL_EVALUATION_ANALYSIS_FAILURE_SIGNAL);
}

export function isFinalEvaluationAnalysisFailureMessage(
  message: EvaluationAssignmentAiMessage,
): boolean {
  return (
    message.senderRole === "AI" &&
    isFinalEvaluationAnalysisFailureContent(message.content)
  );
}

export function isFinalEvaluationAnalysisSuccessMessage(
  message: EvaluationAssignmentAiMessage,
): boolean {
  return (
    isFinalEvaluationAnalysisAiMessage(message) &&
    !isFinalEvaluationAnalysisFailureContent(message.content)
  );
}

export function isFinalEvaluationAnalysisAiMessage(
  message: EvaluationAssignmentAiMessage,
): boolean {
  if (message.senderRole !== "AI") {
    return false;
  }
  const content = message.content;
  if (content.trimStart().startsWith("تحلیل نهایی ارزیابی")) {
    return true;
  }
  if (
    content.includes("نتیجهٔ رسمی ارزیابی برای ارزیابی‌شونده منتشر شد")
  ) {
    return true;
  }
  // پیام‌های تحلیل قدیمی که فقط generative UI داشتند (پایین‌به‌بالا و …)
  if (
    message.responseBlocks &&
    !content.trimStart().startsWith("تحلیل خودارزیابی") &&
    content.trimStart().startsWith("##")
  ) {
    return true;
  }
  return false;
}