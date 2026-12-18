import type { EvaluationAssignmentAiMessage } from "./api";
import { isEvaluationAssignmentAiProviderErrorContent } from "./evaluationAiProviderError";

export function isEvaluationAiProviderErrorMessage(
  message: EvaluationAssignmentAiMessage,
): boolean {
  return (
    message.senderRole === "AI" &&
    isEvaluationAssignmentAiProviderErrorContent(message.content)
  );
}

export function canRetryEvaluationAiForHuman(
  humanMessageId: string,
  messages: EvaluationAssignmentAiMessage[],
  isChatBusy: boolean,
): boolean {
  if (isChatBusy || !humanMessageId) return false;
  const humanIndex = messages.findIndex((m) => m.id === humanMessageId);
  if (humanIndex < 0) return false;
  const human = messages[humanIndex];
  if (human.senderRole === "AI") return false;
  for (let i = humanIndex + 1; i < messages.length; i += 1) {
    const next = messages[i];
    if (next.senderRole === "AI") {
      return isEvaluationAiProviderErrorMessage(next);
    }
  }
  return true;
}

export function canRetryEvaluationAiAssistantMessage(
  message: EvaluationAssignmentAiMessage,
  messages: EvaluationAssignmentAiMessage[],
  isChatBusy: boolean,
): boolean {
  if (isChatBusy || message.senderRole !== "AI") return false;
  if (!isEvaluationAiProviderErrorMessage(message)) return false;
  return Boolean(message.humanMessageId);
}