import type { EvaluationAssignmentAiMessage } from "./api";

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