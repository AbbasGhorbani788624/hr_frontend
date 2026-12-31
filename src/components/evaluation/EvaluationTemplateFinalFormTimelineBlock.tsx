import { Check, ClipboardList, LoaderCircle, UserRound } from "lucide-react";
import { useState } from "react";
import type { EvaluationFinalForm } from "../../evaluation/api";
import { formatEvaluationAiMessageTime } from "../../evaluation/evaluationAiChatFormat";
import { Button } from "../ui/Button";
import { EvaluationQuestionView } from "./EvaluationSelfAssessmentQuestions";
import { evaluationTimelineBlockClass } from "../../evaluation/evaluationChatRoleChrome";

type Props = {
  formTitle: string;
  questions: NonNullable<EvaluationFinalForm["formSchema"]>["questions"];
  responses: Record<string, unknown>;
  canEdit: boolean;
  onResponseChange: (questionId: string, value: unknown) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  submitted: boolean;
  authorName?: string | null;
  submittedAt?: string | null;
  recapAfterAnalysis?: boolean;
};

export function EvaluationTemplateFinalFormTimelineBlock({
  formTitle,
  questions,
  responses,
  canEdit,
  onResponseChange,
  onSubmit,
  isSubmitting,
  submitted,
  authorName,
  submittedAt,
  recapAfterAnalysis = false,
}: Props) {
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const roleLabel = "ارزیاب";
  const displayName = authorName?.trim() || roleLabel;

  const missingRequired = questions.some((question) => {
    if (!question.required || !canEdit) return false;
    const value = responses[question.id ?? ""];
    if (question.questionType === "TEXT") return !String(value ?? "").trim();
    if (question.questionType === "MULTIPLE_CHOICE") {
      return !Array.isArray(value) || value.length === 0;
    }
    return value === null || value === undefined || value === "";
  });

  const handleSubmit = () => {
    setSubmitAttempted(true);
    if (missingRequired) return;
    onSubmit();
  };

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
            {submittedAt ? (
              <>
                <span className="mx-1.5 text-border" aria-hidden="true">
                  ·
                </span>
                <time dateTime={submittedAt}>
                  {formatEvaluationAiMessageTime(submittedAt)}
                </time>
              </>
            ) : null}
          </p>
        </div>
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ClipboardList className="size-4" aria-hidden="true" />
        </span>
      </header>

      <div className="mt-3">
        <h3 className="text-sm font-bold text-text-primary">{formTitle}</h3>
        {recapAfterAnalysis ? (
          <p className="mt-1 text-[11px] leading-5 text-text-secondary">
            پاسخ‌های ثبت‌شده ارزیاب پس از تحلیل نهایی — سؤال‌ها و توضیحات همان‌طور که
            در فرم وارد شده نمایش داده می‌شود.
          </p>
        ) : null}
        {questions.length ? (
          <ol className="mt-3 space-y-3">
            {questions.map((question, index) => (
              <EvaluationQuestionView
                key={question.id ?? `${index}`}
                question={question}
                index={index}
                responses={responses}
                submitted={submitted || !canEdit}
                onResponseChange={onResponseChange}
              />
            ))}
          </ol>
        ) : (
          <p className="mt-3 text-xs text-text-secondary">
            سوالی در قالب دوره تعریف نشده است.
          </p>
        )}

        {submitAttempted && missingRequired && canEdit ? (
          <p className="mt-3 text-xs font-semibold text-danger">
            لطفاً همهٔ سوالات الزامی را پاسخ دهید.
          </p>
        ) : null}

        {canEdit && !submitted && questions.length > 0 ? (
          <div className="mt-4 flex justify-end">
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="h-10 gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isSubmitting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              ارسال ارزیابی نهایی
            </Button>
          </div>
        ) : null}

        {submitted ? (
          <p className="mt-3 text-xs font-semibold text-success">ارزیابی نهایی ارسال شد.</p>
        ) : null}
      </div>
    </article>
  );
}