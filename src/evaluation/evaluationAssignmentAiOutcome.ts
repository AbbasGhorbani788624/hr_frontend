export const ASSIGNMENT_AI_OUTCOMES = {
  MESSAGE_ONLY: "MESSAGE_ONLY",
  FORM_CREATED: "FORM_CREATED",
  AI_FAILED: "AI_FAILED",
  REJECTED: "REJECTED",
} as const;

export type AssignmentAiOutcome =
  (typeof ASSIGNMENT_AI_OUTCOMES)[keyof typeof ASSIGNMENT_AI_OUTCOMES];

export const ASSIGNMENT_AI_ERROR_CATEGORIES = {
  NONE: "NONE",
  USER: "USER",
  APP: "APP",
  AI_PROVIDER: "AI_PROVIDER",
} as const;

export type AssignmentAiErrorCategory =
  (typeof ASSIGNMENT_AI_ERROR_CATEGORIES)[keyof typeof ASSIGNMENT_AI_ERROR_CATEGORIES];

export type AssignmentAiPostOutcomeFields = {
  outcome: AssignmentAiOutcome;
  errorCategory: AssignmentAiErrorCategory;
  errorCode: string | null;
  aiRunId: string | null;
  humanMessageId: string | null;
  providerError: boolean;
};

export function isSelfAssessmentFormCreated(
  result: Pick<AssignmentAiPostOutcomeFields, "outcome" | "providerError">,
): boolean {
  return (
    !result.providerError && result.outcome === ASSIGNMENT_AI_OUTCOMES.FORM_CREATED
  );
}

export function isSelfAssessmentAiProviderFailure(
  result: Pick<
    AssignmentAiPostOutcomeFields,
    "outcome" | "errorCategory" | "providerError"
  >,
): boolean {
  return (
    result.providerError ||
    result.outcome === ASSIGNMENT_AI_OUTCOMES.AI_FAILED ||
    result.errorCategory === ASSIGNMENT_AI_ERROR_CATEGORIES.AI_PROVIDER
  );
}

export function formatAiRunSupportId(aiRunId: string | null | undefined): string {
  const id = String(aiRunId ?? "").trim();
  if (!id) return "";
  return id.length <= 12 ? id : `…${id.slice(-8)}`;
}