import { Check, LoaderCircle } from "lucide-react";
import { useMemo, useState } from "react";
import type { EvaluationGoal } from "../../evaluation/api";
import {
  listLockedGoalsForChat,
  SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID,
} from "../../evaluation/evaluationGoalContextChat";
import { parseRatingScaleScore } from "../../evaluation/evaluationRatingScaleResponse";
import { FINAL_EVALUATION_SUPPLEMENTARY_NOTE_QUESTION_ID } from "../../evaluation/evaluationFinalEvaluationConstants";
import { Button } from "../ui/Button";
import { Textarea } from "../ui/Textarea";
import { EvaluationLockedGoalCriteriaBoard } from "./EvaluationLockedGoalCriteriaBoard";

type Props = {
  goals: EvaluationGoal[];
  responses: Record<string, unknown>;
  canEdit: boolean;
  onRateGoal: (goalId: string, levelScore: number) => void;
  onSupplementaryNoteChange: (value: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  /** مشاهدهٔ ارزیاب — بدون ارسال و بدون تعامل */
  audience?: "evaluatee" | "evaluator";
  evaluateeSubmitted?: boolean;
  /** داخل حباب پیام چت — بدون قاب دوباره */
  embedded?: boolean;
  formKind?: "self_assessment" | "final_evaluation";
  supplementaryNoteQuestionId?: string;
};

export function EvaluationSelfAssessmentInlineChatForm({
  goals,
  responses,
  canEdit,
  onRateGoal,
  onSupplementaryNoteChange,
  onSubmit,
  isSubmitting,
  audience = "evaluatee",
  evaluateeSubmitted = false,
  embedded = false,
  formKind = "self_assessment",
  supplementaryNoteQuestionId,
}: Props) {
  const isFinalEvaluation = formKind === "final_evaluation";
  const noteQuestionId =
    supplementaryNoteQuestionId ??
    (isFinalEvaluation
      ? FINAL_EVALUATION_SUPPLEMENTARY_NOTE_QUESTION_ID
      : SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID);
  const evaluatorView = audience === "evaluator" && !isFinalEvaluation;
  const effectiveCanEdit = canEdit && !evaluatorView;
  const boardGoals = useMemo(() => {
    const locked = listLockedGoalsForChat(goals);
    return locked.length > 0 ? locked : goals;
  }, [goals]);

  const [submitAttempted, setSubmitAttempted] = useState(false);

  const firstMissingGoal = boardGoals.find((goal) => {
    return parseRatingScaleScore(responses[goal.id]) == null;
  });

  const supplementaryValue =
    typeof responses[noteQuestionId] === "string"
      ? (responses[noteQuestionId] as string)
      : "";

  const handleSubmit = () => {
    setSubmitAttempted(true);
    if (firstMissingGoal) {
      return;
    }
    onSubmit();
  };

  const shellClassName = embedded
    ? "w-full"
    : "mx-auto w-full max-w-5xl rounded-2xl border border-border bg-surface/80 p-4 shadow-sm sm:p-5";
  const Shell = embedded ? "div" : "article";

  return (
    <Shell
      id={
        isFinalEvaluation
          ? "final-evaluation-inline-chat-form"
          : "self-assessment-inline-chat-form"
      }
      className={shellClassName}
    >
      <header className="mb-4">
        <h2 className="text-sm font-bold text-text-primary">
          {isFinalEvaluation ? "ارزیابی نهایی" : "خودارزیابی"}
        </h2>
        <p className="mt-1 text-xs leading-6 text-text-secondary">
          {isFinalEvaluation
            ? evaluateeSubmitted
              ? "پاسخ‌های ارزیابی نهایی برای هر هدف عملکردی و توضیحات تکمیلی (فقط مشاهده)."
              : "برای هر هدف عملکردی یک سطح انتخاب کنید؛ پس از ارسال، تحلیل نهایی در همین گفتگو نمایش داده می‌شود."
            : evaluatorView
              ? evaluateeSubmitted
                ? "پاسخ‌های خودارزیابی ارزیابی‌شونده برای هر هدف عملکردی (فقط مشاهده)."
                : "ارزیابی‌شونده هنوز خودارزیابی را ارسال نکرده است؛ سطوح انتخاب‌شده (در صورت تکمیل) فقط برای مشاهده است."
              : "برای هر هدف عملکردی یک سطح انتخاب کنید؛ در پایان خودارزیابی را ارسال کنید تا دستیار تحلیل را در همین گفتگو نمایش دهد."}
        </p>
      </header>

      <EvaluationLockedGoalCriteriaBoard
        goals={boardGoals}
        selectedCriterionId=""
        onSelectCriterion={() => {}}
        disabled={!effectiveCanEdit || isSubmitting}
        readOnly={evaluatorView}
        selfAssessmentFillActive
        selfAssessmentDetailLayout
        selfAssessmentRatings={responses}
        onRateGoal={onRateGoal}
      />

      <div className="mt-5 border-t border-border/60 pt-4">
        <label className="block text-xs font-bold text-text-primary">
          توضیحات تکمیلی
          <span className="mr-1 font-normal text-text-secondary">(اختیاری)</span>
          <Textarea
            value={supplementaryValue}
            maxLength={5000}
            rows={3}
            disabled={!effectiveCanEdit || isSubmitting}
            onChange={(event) =>
              onSupplementaryNoteChange(event.currentTarget.value)
            }
            placeholder={
              isFinalEvaluation
                ? "شواهد، مثال‌ها یا توضیحات تکمیلی دربارهٔ عملکرد…"
                : "شواهد، مثال‌ها یا نکات تکمیلی دربارهٔ عملکرد خود…"
            }
            className="mt-2 min-h-[88px] w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
          />
        </label>
      </div>

      {submitAttempted && firstMissingGoal ? (
        <p className="mt-3 text-xs font-semibold text-danger" role="alert">
          برای هدف «{firstMissingGoal.title}» هنوز سطحی انتخاب نشده است.
        </p>
      ) : null}

      {!evaluatorView || isFinalEvaluation ? (
        <div className="mt-4 flex justify-end">
          <Button
            type="button"
            disabled={!effectiveCanEdit || isSubmitting}
            onClick={handleSubmit}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {isSubmitting ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Check className="size-4" aria-hidden />
            )}
            {isFinalEvaluation ? "ارسال ارزیابی نهایی" : "ارسال خودارزیابی"}
          </Button>
        </div>
      ) : null}
    </Shell>
  );
}