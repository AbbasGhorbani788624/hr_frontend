import type { EvaluationAssignmentAiMessage } from "./api";
import { resolveEvaluationGenerativeUiResponse } from "./evaluationAiResponseBlocks";

export type AssignmentAiPosterRole = "EVALUATEE" | "EVALUATOR";

export const SELF_ASSESSMENT_INITIAL_FORM_PURPOSE = "SELF_ASSESSMENT_INITIAL";

function readWireFormBlocks(
  message: Pick<EvaluationAssignmentAiMessage, "responseBlocks" | "aiResponse">,
): Array<{
  type?: string;
  metadata?: { evaluationForm?: { formPurpose?: string; ownerRole?: string } };
}> {
  const stored = message.responseBlocks;
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    const wire = (stored as { wireMessage?: { blocks?: unknown[] } }).wireMessage;
    if (wire?.blocks?.length) {
      return wire.blocks as Array<{
        type?: string;
        metadata?: {
          evaluationForm?: { formPurpose?: string; ownerRole?: string };
        };
      }>;
    }
  }
  return [];
}

/** فرم wire خودارزیابی آغاز دوره — تکمیل از کارت اهداف است نه حباب AI */
export function messageIsSelfAssessmentInitialAiForm(
  message: Pick<EvaluationAssignmentAiMessage, "responseBlocks" | "aiResponse">,
): boolean {
  for (const block of readWireFormBlocks(message)) {
    if (block?.type !== "form") {
      continue;
    }
    return (
      block.metadata?.evaluationForm?.formPurpose ===
      SELF_ASSESSMENT_INITIAL_FORM_PURPOSE
    );
  }
  return false;
}

export function shouldSuppressSelfAssessmentAiFormBubble(
  message: Pick<EvaluationAssignmentAiMessage, "responseBlocks" | "aiResponse">,
  options: {
    suppressSelfAssessmentAiForm?: boolean;
    posterRole?: AssignmentAiPosterRole | null;
  },
): boolean {
  if (options.suppressSelfAssessmentAiForm) {
    return true;
  }
  return (
    options.posterRole === "EVALUATOR" &&
    messageIsSelfAssessmentInitialAiForm(message)
  );
}

export function shouldHideSelfAssessmentFormOnlyAiBubble(
  message: Pick<
    EvaluationAssignmentAiMessage,
    "id" | "responseBlocks" | "aiResponse"
  >,
  options: {
    suppressSelfAssessmentAiForm?: boolean;
    posterRole?: AssignmentAiPosterRole | null;
  },
): boolean {
  if (
    !shouldSuppressSelfAssessmentAiFormBubble(message, options)
  ) {
    return false;
  }
  return (
    messageHasCollectableAiForm(message) ||
    messageIsSelfAssessmentInitialAiForm(message)
  );
}

export function messageHasCollectableAiForm(
  message: Pick<
    EvaluationAssignmentAiMessage,
    "id" | "responseBlocks" | "aiResponse"
  >,
): boolean {
  const generative = resolveEvaluationGenerativeUiResponse(message);
  if (!generative?.blocks?.length) {
    return false;
  }
  return generative.blocks.some(
    (block) =>
      block.type === "form" &&
      Array.isArray(block.fields) &&
      block.fields.length > 0,
  );
}

function readOwnerFromWireMetadata(
  message: EvaluationAssignmentAiMessage,
): AssignmentAiPosterRole | null {
  for (const block of readWireFormBlocks(message)) {
    if (block.type !== "form") continue;
    const record = block;
    const formMeta = record.metadata?.evaluationForm as
      | { ownerRole?: string; submitted?: boolean; locked?: boolean }
      | undefined;
    if (formMeta?.submitted || formMeta?.locked) {
      return null;
    }
    const owner = formMeta?.ownerRole;
    if (owner === "EVALUATEE" || owner === "EVALUATOR") {
      return owner;
    }
  }
  return null;
}

export function resolveAssignmentAiFormOwnerRole(
  aiMessage: EvaluationAssignmentAiMessage,
  allMessages: EvaluationAssignmentAiMessage[],
): AssignmentAiPosterRole | null {
  if (aiMessage.senderRole !== "AI" || !messageHasCollectableAiForm(aiMessage)) {
    return null;
  }

  const fromMetadata = readOwnerFromWireMetadata(aiMessage);
  if (fromMetadata) {
    return fromMetadata;
  }

  if (!aiMessage.humanMessageId) {
    return null;
  }
  const human = allMessages.find((m) => m.id === aiMessage.humanMessageId);
  if (human?.senderRole === "EVALUATEE" || human?.senderRole === "EVALUATOR") {
    return human.senderRole;
  }
  return null;
}

function isFinalFormLockedInMessage(
  message: EvaluationAssignmentAiMessage,
): boolean {
  for (const block of readWireFormBlocks(message)) {
    if (block.type !== "form") continue;
    const record = block as {
      metadata?: { evaluationForm?: { submitted?: boolean; locked?: boolean } };
    };
    const meta = record.metadata?.evaluationForm;
    if (meta?.submitted || meta?.locked) {
      return true;
    }
  }
  return false;
}

export function canPosterCompleteAssignmentAiForm(
  aiMessage: EvaluationAssignmentAiMessage,
  allMessages: EvaluationAssignmentAiMessage[],
  posterRole: AssignmentAiPosterRole | null,
): boolean {
  if (!posterRole || isFinalFormLockedInMessage(aiMessage)) {
    return false;
  }
  const owner = resolveAssignmentAiFormOwnerRole(aiMessage, allMessages);
  return Boolean(owner && owner === posterRole);
}