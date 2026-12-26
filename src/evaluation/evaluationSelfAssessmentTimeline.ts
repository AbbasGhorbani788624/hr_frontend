import type { EvaluationAssignmentAiMessage } from "./api";

export function isSelfAssessmentAnalysisAiMessage(
  message: EvaluationAssignmentAiMessage,
): boolean {
  if (message.senderRole !== "AI") {
    return false;
  }
  return String(message.content ?? "")
    .trimStart()
    .startsWith("تحلیل خودارزیابی");
}