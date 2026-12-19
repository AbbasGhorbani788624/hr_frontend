import type { AssignmentAiPosterRole } from "./evaluationAssignmentAiFormOwnership";

export type { AssignmentAiPosterRole } from "./evaluationAssignmentAiFormOwnership";
export {
  canPosterCompleteAssignmentAiForm,
  messageHasCollectableAiForm,
  resolveAssignmentAiFormOwnerRole,
} from "./evaluationAssignmentAiFormOwnership";

export const FORM_RESPONSE_CONTENT_PREFIX = "پاسخ‌های فرم «";

export function isAssignmentAiFormResponseContent(
  content: string | null | undefined,
): boolean {
  return String(content ?? "").trimStart().startsWith(FORM_RESPONSE_CONTENT_PREFIX);
}

/** Chat is optional; composer is open when phase/role allow posting. */
export function resolveAssignmentAiComposerAccess({
  posterRole,
}: {
  posterRole: AssignmentAiPosterRole | null;
}): { canPost: boolean; disabledReason?: string } {
  if (!posterRole) {
    return { canPost: false };
  }
  return { canPost: true };
}