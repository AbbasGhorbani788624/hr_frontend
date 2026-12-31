import { UserRound } from "lucide-react";
import type { ComponentProps } from "react";
import { formatEvaluationAiMessageTime } from "../../evaluation/evaluationAiChatFormat";
import { EvaluationSelfAssessmentInlineChatForm } from "./EvaluationSelfAssessmentInlineChatForm";
import { evaluationTimelineBlockClass } from "../../evaluation/evaluationChatRoleChrome";

type FormProps = ComponentProps<typeof EvaluationSelfAssessmentInlineChatForm>;

type Props = Omit<FormProps, "formKind" | "embedded"> & {
  authorName?: string | null;
  createdAt?: string | null;
  recapAfterAnalysis?: boolean;
};

export function EvaluationFinalEvaluationTimelineBlock({
  authorName,
  createdAt,
  evaluateeSubmitted,
  recapAfterAnalysis = false,
  ...formProps
}: Props) {
  const roleLabel = "ارزیاب";
  const displayName = authorName?.trim() || roleLabel;

  const chrome = evaluationTimelineBlockClass.EVALUATOR;

  return (
    <article
      className={`w-full rounded-2xl border p-3.5 shadow-sm sm:p-4 ${chrome.bubble}`}
      aria-label="ارزیابی نهایی"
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
      {recapAfterAnalysis ? (
        <p className="mt-2 text-[11px] leading-5 text-text-secondary">
          پاسخ‌های ثبت‌شده ارزیاب پس از تحلیل نهایی — برای مرور سطح هر هدف و توضیحات
          تکمیلی.
        </p>
      ) : null}
      <div className="mt-3">
        <EvaluationSelfAssessmentInlineChatForm
          {...formProps}
          formKind="final_evaluation"
          evaluateeSubmitted={evaluateeSubmitted}
          embedded
        />
      </div>
    </article>
  );
}