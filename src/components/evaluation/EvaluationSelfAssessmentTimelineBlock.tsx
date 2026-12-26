import { UserRound } from "lucide-react";
import type { ComponentProps } from "react";
import { formatEvaluationAiMessageTime } from "../../evaluation/evaluationAiChatFormat";
import { EvaluationSelfAssessmentInlineChatForm } from "./EvaluationSelfAssessmentInlineChatForm";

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

  return (
    <article
      className="w-full rounded-2xl border border-sky-200/80 bg-sky-50/90 p-3.5 shadow-sm sm:p-4 dark:border-sky-900/50 dark:bg-sky-950/30"
      aria-label="خودارزیابی"
    >
      <header className="flex flex-wrap items-center gap-2 gap-y-1">
        <span
          className="inline-flex size-8 items-center justify-center rounded-lg bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-100"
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