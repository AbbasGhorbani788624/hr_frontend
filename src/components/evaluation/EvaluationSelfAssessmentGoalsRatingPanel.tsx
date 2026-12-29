import { Check, LoaderCircle } from "lucide-react";
import { useMemo } from "react";
import type { EvaluationGoal } from "../../evaluation/api";
import { parseRatingScaleScore } from "../../evaluation/evaluationRatingScaleResponse";
import {
  listLockedGoalsForChat,
  SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID,
} from "../../evaluation/evaluationGoalContextChat";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";
import { Textarea } from "../ui/Textarea";

type Props = {
  goals: EvaluationGoal[];
  responses: Record<string, unknown>;
  onRateGoal: (goalId: string, levelScore: number) => void;
  onSupplementaryNoteChange: (value: string) => void;
  onSubmit: () => void;
  isSubmitting: boolean;
};

/**
 * امتیازدهی خودارزیابی بیرون از محیط چت (منطق فرم بدون تغییر).
 */
export function EvaluationSelfAssessmentGoalsRatingPanel({
  goals,
  responses,
  onRateGoal,
  onSupplementaryNoteChange,
  onSubmit,
  isSubmitting,
}: Props) {
  const lockedGoals = useMemo(() => listLockedGoalsForChat(goals), [goals]);
  const supplementaryValue =
    typeof responses[SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID] ===
    "string"
      ? (responses[SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID] as string)
      : "";

  const missingGoalRatings = lockedGoals.some((goal) => {
    return parseRatingScaleScore(responses[goal.id]) == null;
  });

  if (!lockedGoals.length) {
    return null;
  }

  return (
    <div className="mt-4 space-y-4 rounded-xl border border-border bg-background/40 p-4">
      <div>
        <p className="text-sm font-bold text-text-primary">ثبت سطح خودارزیابی</p>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          برای هر هدف یک سطح انتخاب کنید؛ گفتگو با دستیار در بخش جداگانهٔ تمام‌صفحه
          است.
        </p>
      </div>
      <ol className="space-y-4">
        {lockedGoals.map((goal, index) => {
          const ratedScore = parseRatingScaleScore(responses[goal.id]);
          const levels = goal.ratingScale?.levels ?? [];
          return (
            <li
              key={goal.id}
              className="rounded-xl border border-border/80 bg-surface/60 p-3"
            >
              <p className="text-xs font-bold leading-6 text-text-primary">
                {toFarsiNumber(String(index + 1))}. {goal.title}
              </p>
              {levels.length > 0 ? (
                <MotionDiv
                  role="group"
                  aria-label={`سطح برای ${goal.title}`}
                  className="mt-2 flex flex-wrap gap-1.5"
                >
                  {levels.map((level) => {
                    const active = ratedScore === level.score;
                    return (
                      <button
                        key={level.score}
                        type="button"
                        disabled={isSubmitting}
                        title={level.description}
                        onClick={() => onRateGoal(goal.id, level.score)}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? "border-primary bg-primary text-white"
                            : "border-border bg-surface text-text-secondary hover:border-primary/30"
                        }`}
                      >
                        {toFarsiNumber(String(level.score))}
                      </button>
                    );
                  })}
                </MotionDiv>
              ) : null}
            </li>
          );
        })}
      </ol>
      <label className="block text-xs font-semibold text-text-primary">
        توضیحات تکمیلی (اختیاری)
        <Textarea
          value={supplementaryValue}
          maxLength={5000}
          rows={2}
          disabled={isSubmitting}
          onChange={(event) =>
            onSupplementaryNoteChange(event.currentTarget.value)
          }
          className="mt-2 min-h-[64px] w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-sm"
        />
      </label>
      <MotionDiv className="flex flex-wrap items-center justify-between gap-2">
        {missingGoalRatings ? (
          <p className="text-xs text-danger" role="status">
            برای همهٔ اهداف باید سطح انتخاب شود.
          </p>
        ) : (
          <p className="text-xs text-text-secondary">
            پس از ارسال، تحلیل هوش مصنوعی آغاز می‌شود.
          </p>
        )}
        <Button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting || missingGoalRatings}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          ارسال خودارزیابی
        </Button>
      </MotionDiv>
    </div>
  );
}

function MotionDiv({
  className,
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...rest}>
      {children}
    </div>
  );
}