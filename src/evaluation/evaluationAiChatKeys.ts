export const evaluationAiConversationKey = (
  companyId: string,
  assignmentId: string,
) =>
  [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "ai-conversation",
  ] as const;

export const evaluationAiMessagesKey = (
  companyId: string,
  assignmentId: string,
) => [...evaluationAiConversationKey(companyId, assignmentId), "messages"] as const;

export const evaluationSelfAssessmentKey = (
  companyId: string,
  assignmentId: string,
) =>
  [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "self-assessment",
  ] as const;

export const SELF_ASSESSMENT_FORM_REQUEST_PREFIX = "[SELF_ASSESSMENT_FORM]";

export function buildSelfAssessmentFormRequestMessage(userPrompt?: string) {
  const tail = userPrompt?.trim();
  return tail
    ? `${SELF_ASSESSMENT_FORM_REQUEST_PREFIX} ${tail}`
    : `${SELF_ASSESSMENT_FORM_REQUEST_PREFIX} لطفاً بر اساس اهداف قفل‌شده، فرم خودارزیابی اولیه را تولید کن.`;
}

export const selfAssessmentIntentStorageKey = (assignmentId: string) =>
  `eval-ai-intent:${assignmentId}:start-form`;

export const selfAssessmentFormNoteStorageKey = (assignmentId: string) =>
  `eval-ai-form-note:${assignmentId}`;