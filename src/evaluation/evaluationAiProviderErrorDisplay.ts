import type { EvaluationAssignmentAiMessage } from "./api";
import {
  PROVIDER_ERROR_ROLE_LABEL,
  resolveProviderErrorHumanSender,
} from "./evaluationAiRetry";

export function formatProviderErrorContextLine(
  aiMessage: EvaluationAssignmentAiMessage,
  allMessages: EvaluationAssignmentAiMessage[],
): string | null {
  const human = resolveProviderErrorHumanSender(aiMessage, allMessages);
  if (!human) return null;
  const roleLabel = PROVIDER_ERROR_ROLE_LABEL[human.role];
  if (human.name) {
    return `این خطا در پاسخ به پیام ${roleLabel} (${human.name}) رخ داد.`;
  }
  return `این خطا در پاسخ به پیام ${roleLabel} رخ داد.`;
}