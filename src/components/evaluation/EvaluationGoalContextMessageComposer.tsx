import { Check, LoaderCircle, Send } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { EvaluationGoal } from "../../evaluation/api";
import { parseRatingScaleScore } from "../../evaluation/evaluationRatingScaleResponse";
import {
  buildGoalChatCriterionOptions,
  goalChatContextFromSelection,
  listLockedGoalsForChat,
  SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID,
  type GoalChatCriterionOption,
} from "../../evaluation/evaluationGoalContextChat";
import { Button } from "../ui/Button";
import { Textarea } from "../ui/Textarea";
import { EvaluationLockedGoalCriteriaBoard } from "./EvaluationLockedGoalCriteriaBoard";

type Props = {
  goals: EvaluationGoal[];
  isSending: boolean;
  onSend: (input: {
    content: string;
    goalChatContext: NonNullable<
      ReturnType<typeof goalChatContextFromSelection>
    >;
  }) => void;
  disabledReason?: string;
  variant?: "default" | "sticky" | "fullscreen";
  criterionChatEnabled?: boolean;
  goalChatBlockedReason?: string;
  selfAssessmentFill?: {
    responses: Record<string, unknown>;
    canEdit: boolean;
    onRateGoal: (goalId: string, levelScore: number) => void;
    onSupplementaryNoteChange: (value: string) => void;
    onSubmit: () => void;
    isSubmitting: boolean;
  };
  selfAssessmentResponses?: Record<string, unknown>;
  /** معیارها فقط برای مطالعه؛ انتخاب در پایین چت */
  readOnly?: boolean;
};

function InlineGoalMessageComposer({
  selectedCriterion,
  draft,
  isSending,
  onDraftChange,
  onSubmit,
}: {
  selectedCriterion: GoalChatCriterionOption;
  draft: string;
  isSending: boolean;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
}) {
  const trimmed = draft.trim();
  const canSend = trimmed.length >= 1 && !isSending;

  return (
    <div className="mt-4 border-t border-primary/20 pt-4">
      <p className="text-xs font-semibold text-primary">
        توضیح دربارهٔ: {selectedCriterion.label}
      </p>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <Textarea
          value={draft}
          maxLength={4000}
          rows={3}
          disabled={isSending}
          onChange={(event) => onDraftChange(event.currentTarget.value)}
          placeholder="توضیح خود را دربارهٔ عملکردتان نسبت به این معیار بنویسید…"
          className="min-h-[88px] flex-1 resize-y rounded-xl border border-border bg-surface px-3 py-2 text-sm"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && canSend) {
              event.preventDefault();
              onSubmit();
            }
          }}
        />
        <Button
          type="button"
          disabled={!canSend}
          onClick={onSubmit}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 self-end rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-50 sm:h-auto sm:min-h-[88px] sm:w-[7.5rem] sm:flex-col"
        >
          <Send className="size-4" aria-hidden="true" />
          ارسال
        </Button>
      </div>
      {!trimmed.length ? (
        <p className="mt-1 text-[11px] text-text-secondary">
          پس از نوشتن متن، دکمه ارسال فعال می‌شود.
        </p>
      ) : null}
    </div>
  );
}

export function EvaluationGoalContextMessageComposer({
  goals,
  isSending,
  onSend,
  disabledReason,
  variant = "default",
  criterionChatEnabled = true,
  goalChatBlockedReason,
  selfAssessmentFill,
  selfAssessmentResponses,
  readOnly = false,
}: Props) {
  const sticky = variant === "sticky" || variant === "fullscreen";
  const selfAssessmentFillActive = Boolean(
    selfAssessmentFill?.canEdit && !criterionChatEnabled,
  );
  const selectionDisabled =
    isSending || (!criterionChatEnabled && !selfAssessmentFillActive);
  const lockedGoals = useMemo(() => listLockedGoalsForChat(goals), [goals]);
  const [criterionId, setCriterionId] = useState("");
  const [draft, setDraft] = useState("");

  const selectedCriterion = useMemo((): GoalChatCriterionOption | null => {
    if (!criterionId) return null;
    for (const goal of lockedGoals) {
      const match = buildGoalChatCriterionOptions(goal).find(
        (o) => o.id === criterionId,
      );
      if (match) return match;
    }
    return null;
  }, [lockedGoals, criterionId]);

  const selectedGoalId = useMemo(() => {
    if (!selectedCriterion) return "";
    return selectedCriterion.id.split(":")[0] ?? "";
  }, [selectedCriterion]);

  const submit = () => {
    const trimmed = draft.trim();
    if (!selectedGoalId || !selectedCriterion || !trimmed || isSending) {
      return;
    }
    const goalChatContext = goalChatContextFromSelection(
      selectedGoalId,
      selectedCriterion,
    );
    if (!goalChatContext) {
      return;
    }
    onSend({ content: trimmed, goalChatContext });
    setDraft("");
  };

  const handleSelectCriterion = (option: GoalChatCriterionOption | null) => {
    setCriterionId(option?.id ?? "");
    if (!option) {
      setDraft("");
    }
  };

  const handleRateGoalAndNotifyAi = useCallback(
    (goalId: string, levelScore: number) => {
      if (!selfAssessmentFill?.canEdit || isSending) {
        return;
      }
      selfAssessmentFill.onRateGoal(goalId, levelScore);
      const goal = lockedGoals.find((g) => g.id === goalId);
      if (!goal) {
        return;
      }
      const option = buildGoalChatCriterionOptions(goal).find(
        (o) => o.kind === "LEVEL" && o.levelScore === levelScore,
      );
      if (!option) {
        return;
      }
      const goalChatContext = goalChatContextFromSelection(goalId, option);
      if (!goalChatContext) {
        return;
      }
      setCriterionId(option.id);
      const levelTitle = option.label.replace(/^\d+\.\s*/, "");
      const content = `برای هدف «${goal.title.trim()}» سطح ${toFarsiNumber(String(levelScore))} (${levelTitle}) را انتخاب می‌کنم و می‌خواهم دربارهٔ عملکردم در همین معیار خودارزیابی کنم.`;
      onSend({ content, goalChatContext });
    },
    [isSending, lockedGoals, onSend, selfAssessmentFill],
  );

  const missingGoalRatings = selfAssessmentFillActive
    ? lockedGoals.some((goal) => {
        return (
          parseRatingScaleScore(selfAssessmentFill?.responses[goal.id]) == null
        );
      })
    : false;

  const supplementaryValue =
    typeof selfAssessmentFill?.responses[
      SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID
    ] === "string"
      ? (selfAssessmentFill.responses[
          SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID
        ] as string)
      : "";

  if (!lockedGoals.length) {
    return (
      <p className="shrink-0 rounded-xl border border-warning/30 bg-warning/5 px-3 py-2.5 text-xs leading-6 text-text-secondary">
        پس از قفل شدن اهداف عملکردی، گفتگو فقط دربارهٔ معیارهای همان اهداف ممکن
        است.
      </p>
    );
  }

  return (
    <div
      className={`shrink-0 space-y-3 ${sticky ? "bg-surface px-1 pt-2" : ""}`}
      dir="rtl"
    >
      {selfAssessmentFillActive ? (
        <p className="text-[11px] leading-5 text-text-secondary">
          {readOnly
            ? "خلاصهٔ اهداف و سطوح فقط برای مرجع است. سطح را از پنل پایین گفتگو انتخاب کنید و برای دستیار ارسال کنید."
            : "با انتخاب هر سطح، همان معیار برای دستیار ارسال می‌شود و پاسخ در گفتگوی بالا نمایش داده می‌شود. پس از انتخاب همهٔ اهداف، خودارزیابی را ارسال کنید."}
        </p>
      ) : null}

      {!selfAssessmentFillActive ? (
        <p className="text-[11px] leading-5 text-text-secondary">
          {readOnly && criterionChatEnabled
            ? "معیارها اینجا فقط نمایش داده می‌شوند؛ انتخاب و ارسال از پنل پایین گفتگو است."
            : criterionChatEnabled
              ? "یک سطح یا معیار را انتخاب کنید؛ کادر توضیح همان‌جا زیر همان هدف باز می‌شود."
              : "پس از آماده شدن تحلیل، می‌توانید معیار انتخاب کنید و دربارهٔ آن گفتگو کنید."}
        </p>
      ) : null}

      {!criterionChatEnabled &&
      !selfAssessmentFillActive &&
      goalChatBlockedReason ? (
        <p
          className="rounded-lg border border-primary/20 bg-primary-light/10 px-3 py-2 text-xs leading-6 text-text-secondary"
          role="status"
        >
          {goalChatBlockedReason}
        </p>
      ) : null}

      {disabledReason ? (
        <p className="rounded-lg border border-border/60 bg-surface/60 px-3 py-2 text-xs leading-6 text-text-secondary">
          {disabledReason}
        </p>
      ) : null}

      <EvaluationLockedGoalCriteriaBoard
        goals={lockedGoals}
        selectedCriterionId={criterionId}
        onSelectCriterion={readOnly ? () => {} : handleSelectCriterion}
        disabled={
          readOnly ||
          isSending ||
          (!selfAssessmentFillActive && selectionDisabled)
        }
        readOnly={readOnly}
        selfAssessmentFillActive={selfAssessmentFillActive}
        selfAssessmentRatings={
          selfAssessmentFill?.responses ?? selfAssessmentResponses
        }
        onRateGoal={
          readOnly || !selfAssessmentFillActive
            ? undefined
            : handleRateGoalAndNotifyAi
        }
        renderComposerForGoal={(goal) =>
          !readOnly &&
          criterionChatEnabled &&
          selectedCriterion &&
          selectedGoalId === goal.id ? (
            <InlineGoalMessageComposer
              selectedCriterion={selectedCriterion}
              draft={draft}
              isSending={isSending}
              onDraftChange={setDraft}
              onSubmit={submit}
            />
          ) : null
        }
      />

      {criterionChatEnabled && !criterionId ? (
        <p className="text-xs text-text-secondary" role="status">
          هنوز معیاری برای گفتگو انتخاب نشده است.
        </p>
      ) : null}

      {selfAssessmentFillActive && !readOnly && selfAssessmentFill ? (
        <div className="space-y-3 border-t border-border pt-4">
          <label className="block text-xs font-semibold text-text-primary">
            توضیحات تکمیلی (اختیاری)
            <Textarea
              value={supplementaryValue}
              maxLength={5000}
              rows={2}
              disabled={selfAssessmentFill.isSubmitting}
              onChange={(event) =>
                selfAssessmentFill.onSupplementaryNoteChange(
                  event.currentTarget.value,
                )
              }
              className="mt-2 min-h-[72px] w-full resize-y rounded-xl border border-border bg-surface px-3 py-2 text-sm"
            />
          </label>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              onClick={selfAssessmentFill.onSubmit}
              disabled={selfAssessmentFill.isSubmitting || missingGoalRatings}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {selfAssessmentFill.isSubmitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              ارسال خودارزیابی
            </Button>
          </div>
          {missingGoalRatings ? (
            <p className="text-xs text-danger" role="status">
              برای همهٔ اهداف باید یک سطح انتخاب کنید.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}