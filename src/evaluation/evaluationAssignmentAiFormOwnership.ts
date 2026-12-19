import type { EvaluationAssignmentAiMessage } from "./api";
import { resolveEvaluationGenerativeUiResponse } from "./evaluationAiResponseBlocks";

export type AssignmentAiPosterRole = "EVALUATEE" | "EVALUATOR";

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
  const stored = message.responseBlocks;
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return null;
  }
  const wire = (stored as { wireMessage?: { blocks?: unknown[] } }).wireMessage;
  if (!wire?.blocks?.length) {
    return null;
  }
  for (const block of wire.blocks) {
    if (!block || typeof block !== "object") continue;
    const record = block as {
      type?: string;
      metadata?: { evaluationForm?: { ownerRole?: string } };
    };
    if (record.type !== "form") continue;
    const formMeta = record.metadata?.evaluationForm;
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
  const stored = message.responseBlocks;
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return false;
  }
  const wire = (stored as { wireMessage?: { blocks?: unknown[] } }).wireMessage;
  if (!wire?.blocks?.length) {
    return false;
  }
  for (const block of wire.blocks) {
    if (!block || typeof block !== "object") continue;
    const record = block as {
      type?: string;
      metadata?: { evaluationForm?: { submitted?: boolean; locked?: boolean } };
    };
    if (record.type !== "form") continue;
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