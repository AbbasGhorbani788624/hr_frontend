import type { ReactNode } from "react";
import type { EvaluationGoal } from "../../evaluation/api";
import {
  buildGoalChatCriterionOptions,
  type GoalChatCriterionOption,
} from "../../evaluation/evaluationGoalContextChat";
import { parseRatingScaleScore } from "../../evaluation/evaluationRatingScaleResponse";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type Props = {
  goals: EvaluationGoal[];
  selectedCriterionId: string;
  onSelectCriterion: (option: GoalChatCriterionOption | null) => void;
  disabled?: boolean;
  renderComposerForGoal?: (
    goal: EvaluationGoal,
    goalIndex: number,
  ) => ReactNode;
  selfAssessmentFillActive?: boolean;
  selfAssessmentRatings?: Record<string, unknown>;
  onRateGoal?: (goalId: string, levelScore: number) => void;
  /** بدون کلیک؛ فقط مرجع بصری داخل چت */
  readOnly?: boolean;
  /** نمایش قفل‌شده و توضیح هدف در حالت تکمیل خودارزیابی (مطابق فرم چت) */
  selfAssessmentDetailLayout?: boolean;
};

function goalStatusFa(status: EvaluationGoal["status"]) {
  if (status === "LOCKED") return "قفل‌شده";
  if (status === "PENDING_AGREEMENT") return "در انتظار توافق";
  return "پیش‌نویس";
}

export function criterionBelongsToGoal(
  criterionId: string,
  goalId: string,
): boolean {
  if (!criterionId) return false;
  return criterionId === goalId || criterionId.startsWith(`${goalId}:`);
}

export function EvaluationLockedGoalCriteriaBoard({
  goals,
  selectedCriterionId,
  onSelectCriterion,
  disabled = false,
  renderComposerForGoal,
  selfAssessmentFillActive = false,
  selfAssessmentRatings,
  onRateGoal,
  readOnly = false,
  selfAssessmentDetailLayout = false,
}: Props) {
  const interactive = !readOnly;
  const showGoalMetaInFill =
    selfAssessmentFillActive && selfAssessmentDetailLayout;
  return (
    <ol className="space-y-4">
      {goals.map((goal, goalIndex) => {
        const options = buildGoalChatCriterionOptions(goal);
        const levelOptions = options.filter((o) => o.kind === "LEVEL");
        const successOption = options.find((o) => o.kind === "SUCCESS");
        const showComposer =
          Boolean(renderComposerForGoal) &&
          criterionBelongsToGoal(selectedCriterionId, goal.id);

        return (
          <li
            key={goal.id}
            className={`rounded-xl border p-4 transition ${
              showComposer
                ? "border-primary/40 bg-primary/[0.03] ring-1 ring-primary/15"
                : "border-border bg-background/40"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-sm font-bold leading-6 text-text-primary">
                {toFarsiNumber(String(goalIndex + 1))}. {goal.title}
              </h3>
              {!selfAssessmentFillActive || showGoalMetaInFill ? (
                <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium text-text-secondary">
                  {goalStatusFa(goal.status)}
                </span>
              ) : null}
            </div>
            {goal.successCriteria?.trim() &&
            (!selfAssessmentFillActive || showGoalMetaInFill) ? (
              <p className="mt-2 text-xs leading-6 text-text-secondary">
                {goal.successCriteria}
              </p>
            ) : null}

            {successOption && !selfAssessmentFillActive ? (
              interactive ? (
                <button
                  type="button"
                  disabled={disabled || selfAssessmentFillActive}
                  onClick={() =>
                    onSelectCriterion(
                      selectedCriterionId === successOption.id
                        ? null
                        : successOption,
                    )
                  }
                  className={`mt-3 w-full rounded-lg border p-3 text-right text-xs transition ${
                    selectedCriterionId === successOption.id
                      ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                      : "border-border bg-surface hover:border-primary/30"
                  }`}
                >
                  <p className="font-bold text-primary">{successOption.label}</p>
                  <p className="mt-1 line-clamp-3 leading-5 text-text-secondary">
                    {successOption.description}
                  </p>
                </button>
              ) : (
                <div className="mt-3 w-full rounded-lg border border-border bg-surface p-3 text-right text-xs">
                  <p className="font-bold text-primary">{successOption.label}</p>
                  <p className="mt-1 leading-5 text-text-secondary">
                    {successOption.description}
                  </p>
                </div>
              )
            ) : null}

            {levelOptions.length > 0 ? (
              <ul
                className={`mt-3 grid gap-2 ${
                  selfAssessmentFillActive
                    ? "grid-cols-1 sm:grid-cols-5"
                    : "sm:grid-cols-2 lg:grid-cols-5"
                }`}
              >
                {levelOptions.map((option) => {
                  const ratedScore = parseRatingScaleScore(
                    selfAssessmentRatings?.[goal.id],
                  );
                  const active = selfAssessmentFillActive
                    ? typeof option.levelScore === "number" &&
                      ratedScore != null &&
                      ratedScore === option.levelScore
                    : selectedCriterionId === option.id;
                  const levelCardClass = `flex h-full w-full flex-col rounded-lg border p-3 text-right text-xs ${
                    selfAssessmentFillActive ? "min-h-[5.5rem]" : "min-h-[7.5rem]"
                  } ${
                    active
                      ? "border-primary bg-primary/10 ring-2 ring-primary/25"
                      : "border-border bg-surface"
                  }`;
                  return (
                    <li key={option.id}>
                      {interactive ? (
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => {
                            if (
                              selfAssessmentFillActive &&
                              onRateGoal &&
                              typeof option.levelScore === "number"
                            ) {
                              onRateGoal(goal.id, option.levelScore);
                              return;
                            }
                            onSelectCriterion(active ? null : option);
                          }}
                          className={`${levelCardClass} transition hover:border-primary/30`}
                        >
                          <p className="font-bold text-primary">{option.label}</p>
                          <p
                            className={`mt-2 flex-1 text-[11px] leading-5 text-text-secondary ${
                              selfAssessmentFillActive
                                ? "line-clamp-3"
                                : "line-clamp-5"
                            }`}
                          >
                            {option.description}
                          </p>
                        </button>
                      ) : (
                        <div className={levelCardClass}>
                          <p className="font-bold text-primary">{option.label}</p>
                          <p
                            className={`mt-2 flex-1 text-[11px] leading-5 text-text-secondary ${
                              selfAssessmentFillActive
                                ? "line-clamp-3"
                                : "line-clamp-5"
                            }`}
                          >
                            {option.description}
                          </p>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {showComposer && renderComposerForGoal
              ? renderComposerForGoal(goal, goalIndex)
              : null}
          </li>
        );
      })}
    </ol>
  );
}