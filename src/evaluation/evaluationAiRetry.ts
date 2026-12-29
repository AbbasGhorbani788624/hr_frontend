import type { EvaluationAssignmentAiMessage } from "./api";
import type { AssignmentAiPosterRole } from "./evaluationAssignmentAiFormOwnership";
import { isEvaluationAssignmentAiProviderErrorContent } from "./evaluationAiProviderError";
import { isFinalEvaluationAnalysisFailureContent } from "./evaluationFinalEvaluationTimeline";

const HUMAN_ROLES = new Set(["EVALUATEE", "EVALUATOR"]);

export function isEvaluationAiProviderErrorMessage(
  message: EvaluationAssignmentAiMessage,
): boolean {
  return (
    message.senderRole === "AI" &&
    isEvaluationAssignmentAiProviderErrorContent(message.content)
  );
}

export function resolveProviderErrorHumanSender(
  aiMessage: EvaluationAssignmentAiMessage,
  allMessages: EvaluationAssignmentAiMessage[],
): {
  role: AssignmentAiPosterRole;
  name: string | null;
} | null {
  if (aiMessage.providerErrorForRole && HUMAN_ROLES.has(aiMessage.providerErrorForRole)) {
    return {
      role: aiMessage.providerErrorForRole,
      name: aiMessage.providerErrorForSenderName ?? null,
    };
  }
  const humanId = aiMessage.humanMessageId;
  if (!humanId) return null;
  const human = allMessages.find((message) => message.id === humanId);
  if (!human || !HUMAN_ROLES.has(human.senderRole)) return null;
  return {
    role: human.senderRole as AssignmentAiPosterRole,
    name: human.senderName ?? null,
  };
}

export function canPosterRetryProviderErrorForAiMessage(
  posterRole: AssignmentAiPosterRole | null,
  aiMessage: EvaluationAssignmentAiMessage,
  allMessages: EvaluationAssignmentAiMessage[],
): boolean {
  if (!posterRole) return false;
  const human = resolveProviderErrorHumanSender(aiMessage, allMessages);
  if (!human) return false;
  return human.role === posterRole;
}

export function canRetryEvaluationAiForHuman(
  humanMessageId: string,
  messages: EvaluationAssignmentAiMessage[],
  isChatBusy: boolean,
  posterRole: AssignmentAiPosterRole | null = null,
): boolean {
  if (isChatBusy || !humanMessageId) return false;
  const humanIndex = messages.findIndex((m) => m.id === humanMessageId);
  if (humanIndex < 0) return false;
  const human = messages[humanIndex];
  if (human.senderRole === "AI") return false;
  if (posterRole && human.senderRole !== posterRole) return false;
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
  posterRole: AssignmentAiPosterRole | null = null,
): boolean {
  if (isChatBusy || message.senderRole !== "AI") return false;
  if (!isEvaluationAiProviderErrorMessage(message)) return false;
  if (!message.humanMessageId) return false;
  return canPosterRetryProviderErrorForAiMessage(posterRole, message, messages);
}

/** خطای تحلیل نهایی پس از ارسال فرم (retry از pipeline، نه ارسال مجدد پیام چت). */
export function canRetryFinalEvaluationAnalysisMessage(
  message: EvaluationAssignmentAiMessage,
  isChatBusy: boolean,
  posterRole: AssignmentAiPosterRole | null = null,
): boolean {
  if (isChatBusy || message.senderRole !== "AI") return false;
  if (!isFinalEvaluationAnalysisFailureContent(message.content)) return false;
  return posterRole === "EVALUATOR";
}

export const PROVIDER_ERROR_ROLE_LABEL: Record<AssignmentAiPosterRole, string> = {
  EVALUATEE: "ارزیابی‌شونده",
  EVALUATOR: "ارزیاب",
};