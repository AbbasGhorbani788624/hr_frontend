import { UserRound } from "lucide-react";
import type { ComponentProps } from "react";
import { formatEvaluationAiMessageTime } from "../../evaluation/evaluationAiChatFormat";
import { EvaluationSelfAssessmentInlineChatForm } from "./EvaluationSelfAssessmentInlineChatForm";
import { evaluationTimelineBlockClass } from "../../evaluation/evaluationChatRoleChrome";

type FormProps = ComponentProps<typeof EvaluationSelfAssessmentInlineChatForm>;

type Props = FormProps & {
  authorName?: string | null;
  createdAt?: string | null;
};

export function EvaluationSelfAssessmentTimelineBlock({
  authorName,
  createdAt,
  ...formProps
}: Props) {
  const roleLabel = "ارزیابی‌شونده";
  const displayName = authorName?.trim() || roleLabel;

  const chrome = evaluationTimelineBlockClass.EVALUATEE;

  return (
    <article
      className={`w-full rounded-2xl border p-3.5 shadow-sm sm:p-4 ${chrome.bubble}`}
      aria-label="خودارزیابی"
    >
      <header className="flex flex-wrap items-center gap-2 gap-y-1">
        <span
          className={`inline-flex size-8 items-center justify-center rounded-lg ${chrome.avatar}`}
          aria-hidden="true"
        >
          <UserRound className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text-primary">{displayName}</p>
          <p className="text-xs text-text-secondary">
            {roleLabel}
            {createdAt ? (
              <>
                <span className="mx-1.5 text-border" aria-hidden="true">
                  ·
                </span>
                <time dateTime={createdAt}>
                  {formatEvaluationAiMessageTime(createdAt)}
                </time>
              </>
            ) : null}
          </p>
        </div>
      </header>
      <div className="mt-3">
        <EvaluationSelfAssessmentInlineChatForm {...formProps} embedded />
      </div>
    </article>
  );
}