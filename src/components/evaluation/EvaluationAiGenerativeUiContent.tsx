import { useMemo } from "react";
import { AIResponseRenderer } from "@/core/renderer/AIResponseRenderer";
import type { FormSubmission } from "@/core/forms/types";
import type { EvaluationAssignmentAiMessage } from "../../evaluation/api";
import {
  canPosterCompleteAssignmentAiForm,
  messageHasCollectableAiForm,
  shouldSuppressSelfAssessmentAiFormBubble,
  type AssignmentAiPosterRole,
} from "../../evaluation/evaluationAssignmentAiFormOwnership";
import {
  displayEvaluationAiMessageContent,
  isEvaluationAssignmentAiProviderErrorContent,
} from "../../evaluation/evaluationAiProviderError";
import { isFinalEvaluationAnalysisFailureContent } from "../../evaluation/evaluationFinalEvaluationTimeline";
import {
  resolveEvaluationGenerativeUiResponse,
  stripSelfAssessmentFormBlocksFromResponse,
} from "../../evaluation/evaluationAiResponseBlocks";
import { evaluationGenerativeUiTheme } from "../../evaluation/evaluationGenerativeUiTheme";
import "@/ai-studio.css";

type Props = {
  message: EvaluationAssignmentAiMessage;
  allMessages?: EvaluationAssignmentAiMessage[];
  posterRole?: AssignmentAiPosterRole | null;
  isChatBusy?: boolean;
  onFormSubmitReply?: (
    replyToAiMessageId: string,
    submission: FormSubmission,
  ) => Promise<boolean>;
  /** فرم خودارزیابی در حباب AI نشان داده نشود (تکمیل از کارت معیارها) */
  suppressSelfAssessmentAiForm?: boolean;
  /** فرم wire ارزیابی نهایی در حباب AI نشان داده نشود (تکمیل inline) */
  suppressFinalEvaluationAiForm?: boolean;
};

export function EvaluationAiGenerativeUiContent({
  message,
  allMessages = [],
  posterRole = null,
  isChatBusy = false,
  onFormSubmitReply,
  suppressSelfAssessmentAiForm = false,
  suppressFinalEvaluationAiForm = false,
}: Props) {
  const rawGenerative = useMemo(
    () => resolveEvaluationGenerativeUiResponse(message),
    [message],
  );

  const effectiveSuppressSelfAssessment = shouldSuppressSelfAssessmentAiFormBubble(
    message,
    { suppressSelfAssessmentAiForm, posterRole },
  );
  const shouldStripForms =
    effectiveSuppressSelfAssessment || suppressFinalEvaluationAiForm;
  const strippedFormsOnly = Boolean(
    shouldStripForms &&
      rawGenerative?.blocks.some((block) => block.type === "form"),
  );

  const generative = useMemo(() => {
    if (!rawGenerative || !shouldStripForms) {
      return rawGenerative;
    }
    return stripSelfAssessmentFormBlocksFromResponse(rawGenerative);
  }, [rawGenerative, shouldStripForms]);

  const plainFallback = displayEvaluationAiMessageContent(
    message.content,
    message.senderRole,
  );

  const hasCollectableForm =
    message.senderRole === "AI" && messageHasCollectableAiForm(message);
  const canCompleteForm =
    hasCollectableForm &&
    canPosterCompleteAssignmentAiForm(message, allMessages, posterRole);

  const formSubmitHandler = useMemo(() => {
    if (!canCompleteForm || !onFormSubmitReply) {
      return undefined;
    }
    return (submission: FormSubmission) =>
      onFormSubmitReply(message.id, submission);
  }, [canCompleteForm, message.id, onFormSubmitReply]);

  if (!generative || generative.blocks.length === 0) {
    if (strippedFormsOnly) {
      return null;
    }
    if (
      plainFallback &&
      !isEvaluationAssignmentAiProviderErrorContent(message.content) &&
      !isFinalEvaluationAnalysisFailureContent(message.content)
    ) {
      return (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-text-primary">
          {plainFallback}
        </p>
      );
    }
    return null;
  }

  return (
    <div dir="auto" className="ai-studio mt-3 min-w-0">
      {hasCollectableForm && !canCompleteForm ? (
        <p className="mb-3 rounded-lg border border-border/80 bg-background/80 px-3 py-2 text-xs leading-5 text-text-secondary">
          این فرم فقط برای مشاهده است؛ تکمیل و ارسال آن فقط توسط صاحب فرم انجام
          می‌شود.
        </p>
      ) : null}
      <AIResponseRenderer
        response={generative}
        mode="inherit"
        theme={evaluationGenerativeUiTheme}
        formContext={{
          ...(formSubmitHandler ? { onFormSubmit: formSubmitHandler } : {}),
          isChatBusy,
          readOnly: hasCollectableForm && !canCompleteForm,
        }}
      />
    </div>
  );
}