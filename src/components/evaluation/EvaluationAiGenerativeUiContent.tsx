import { useMemo } from "react";
import { AIResponseRenderer } from "@/core/renderer/AIResponseRenderer";
import type { FormSubmissionHandler } from "@/core/forms/types";
import type { EvaluationAssignmentAiMessage } from "../../evaluation/api";
import {
  displayEvaluationAiMessageContent,
  isEvaluationAssignmentAiProviderErrorContent,
} from "../../evaluation/evaluationAiProviderError";
import { resolveEvaluationGenerativeUiResponse } from "../../evaluation/evaluationAiResponseBlocks";
import { evaluationGenerativeUiTheme } from "../../evaluation/evaluationGenerativeUiTheme";
import "@/ai-studio.css";

type Props = {
  message: EvaluationAssignmentAiMessage;
  isChatBusy?: boolean;
  onFormSubmit?: FormSubmissionHandler;
};

export function EvaluationAiGenerativeUiContent({
  message,
  isChatBusy = false,
  onFormSubmit,
}: Props) {
  const generative = useMemo(
    () => resolveEvaluationGenerativeUiResponse(message),
    [message],
  );

  const plainFallback = displayEvaluationAiMessageContent(
    message.content,
    message.senderRole,
  );

  if (!generative || generative.blocks.length === 0) {
    if (
      plainFallback &&
      !isEvaluationAssignmentAiProviderErrorContent(message.content)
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
      <AIResponseRenderer
        response={generative}
        mode="inherit"
        theme={evaluationGenerativeUiTheme}
        formContext={{
          ...(onFormSubmit ? { onFormSubmit } : {}),
          isChatBusy,
          readOnly: !onFormSubmit,
        }}
      />
    </div>
  );
}