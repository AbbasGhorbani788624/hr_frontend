import { memo } from "react";
import { Bot, RefreshCw, UserRound } from "lucide-react";
import type { FormSubmission } from "@/core/forms/types";
import type { EvaluationAssignmentAiMessage } from "../../evaluation/api";
import type { AssignmentAiPosterRole } from "../../evaluation/evaluationAssignmentAiFormOwnership";
import { formatEvaluationAiMessageTime } from "../../evaluation/evaluationAiChatFormat";
import {
  displayEvaluationAiMessageContent,
  isEvaluationAssignmentAiProviderErrorContent,
} from "../../evaluation/evaluationAiProviderError";
import { formatProviderErrorContextLine } from "../../evaluation/evaluationAiProviderErrorDisplay";
import {
  canRetryEvaluationAiAssistantMessage,
  canRetryEvaluationAiForHuman,
} from "../../evaluation/evaluationAiRetry";
import { resolveEvaluationGenerativeUiResponse } from "../../evaluation/evaluationAiResponseBlocks";
import { Button } from "../ui/Button";
import { EvaluationAiGenerativeUiContent } from "./EvaluationAiGenerativeUiContent";

const ROLE_LABEL: Record<string, string> = {
  EVALUATEE: "ارزیابی‌شونده",
  EVALUATOR: "ارزیاب",
  AI: "دستیار هوشمند",
};

const roleStyles: Record<string, string> = {
  EVALUATEE:
    "border-sky-200/80 bg-sky-50/90 dark:border-sky-900/50 dark:bg-sky-950/30",
  EVALUATOR:
    "border-teal-200/80 bg-teal-50/90 dark:border-teal-900/50 dark:bg-teal-950/30",
  AI: "border-slate-200 bg-slate-50/90 dark:border-slate-700 dark:bg-slate-900/40",
};

type Props = {
  message: EvaluationAssignmentAiMessage;
  allMessages?: EvaluationAssignmentAiMessage[];
  isPending?: boolean;
  isChatBusy?: boolean;
  posterRole?: AssignmentAiPosterRole | null;
  onFormSubmitReply?: (
    replyToAiMessageId: string,
    submission: FormSubmission,
  ) => Promise<boolean>;
  onRetryHumanMessage?: (humanMessageId: string) => void;
};

function EvaluationAiChatMessageBubbleComponent({
  message,
  allMessages = [],
  isPending = false,
  isChatBusy = false,
  posterRole = null,
  onFormSubmitReply,
  onRetryHumanMessage,
}: Props) {
  const isAi = message.senderRole === "AI";
  const roleLabel = ROLE_LABEL[message.senderRole] ?? message.senderRole;
  const borderStyle =
    roleStyles[message.senderRole] ?? "border-border bg-surface";
  const displayContent = displayEvaluationAiMessageContent(
    message.content,
    message.senderRole,
  );
  const isProviderError =
    isAi && isEvaluationAssignmentAiProviderErrorContent(message.content);
  const providerErrorContextLine = isProviderError
    ? formatProviderErrorContextLine(message, allMessages)
    : null;
  const generative =
    isAi && !isPending ? resolveEvaluationGenerativeUiResponse(message) : null;
  const hasGenerativeBlocks = Boolean(generative && generative.blocks.length > 0);
  const showPlainText =
    !isAi || isPending || isProviderError;
  const showRetryOnAssistant =
    isProviderError &&
    canRetryEvaluationAiAssistantMessage(
      message,
      allMessages,
      isChatBusy,
      posterRole,
    ) &&
    Boolean(onRetryHumanMessage && message.humanMessageId);
  const showRetryOnHuman =
    !isAi &&
    !isPending &&
    Boolean(onRetryHumanMessage) &&
    canRetryEvaluationAiForHuman(
      message.id,
      allMessages,
      Boolean(isChatBusy),
      posterRole,
    );
  const showRetry = showRetryOnAssistant || showRetryOnHuman;
  const retryHumanTargetId = showRetryOnAssistant
    ? message.humanMessageId
    : showRetryOnHuman
      ? message.id
      : null;

  return (
    <article
      className={`rounded-2xl border p-3.5 shadow-sm sm:p-4 ${borderStyle} ${
        isPending ? "opacity-80" : ""
      }`}
      aria-busy={isPending}
    >
      <header className="flex flex-wrap items-center gap-2 gap-y-1">
        <span
          className={`inline-flex size-8 items-center justify-center rounded-lg ${
            isAi
              ? "bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              : message.senderRole === "EVALUATEE"
                ? "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-100"
                : "bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-100"
          }`}
          aria-hidden="true"
        >
          {isAi ? (
            <Bot className="size-4" />
          ) : (
            <UserRound className="size-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text-primary">
            {message.senderName ?? roleLabel}
          </p>
          <p className="text-xs text-text-secondary">
            {roleLabel}
            <span className="mx-1.5 text-border" aria-hidden="true">
              ·
            </span>
            <time dateTime={message.createdAt}>
              {formatEvaluationAiMessageTime(message.createdAt)}
            </time>
            {isPending ? (
              <span className="mr-2 text-primary"> · در حال ارسال</span>
            ) : null}
          </p>
        </div>
      </header>
      {showPlainText && displayContent ? (
        <div className="mt-3 space-y-2">
          {providerErrorContextLine ? (
            <p className="text-xs font-medium text-text-secondary">
              {providerErrorContextLine}
            </p>
          ) : null}
          <p
            role={isProviderError ? "alert" : undefined}
            className={`whitespace-pre-wrap text-sm leading-7 ${
              isProviderError ? "font-semibold text-danger" : "text-text-primary"
            }`}
          >
            {displayContent}
          </p>
        </div>
      ) : null}
      {showRetry && retryHumanTargetId ? (
        <div className="mt-3 flex justify-end">
          <Button
            type="button"
            className="h-9 gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-text-primary"
            onClick={() => onRetryHumanMessage?.(retryHumanTargetId)}
            disabled={isChatBusy}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            تلاش دوباره
          </Button>
        </div>
      ) : null}
      {isAi && !isPending ? (
        <EvaluationAiGenerativeUiContent
          message={message}
          allMessages={allMessages}
          posterRole={posterRole}
          isChatBusy={isChatBusy}
          onFormSubmitReply={onFormSubmitReply}
        />
      ) : null}
    </article>
  );
}

export const EvaluationAiChatMessageBubble = memo(
  EvaluationAiChatMessageBubbleComponent,
);