import { Send } from "lucide-react";
import { useMemo, useState } from "react";
import type { EvaluationGoal } from "../../evaluation/api";
import {
  buildGoalChatCriterionOptions,
  goalChatContextFromSelection,
  listLockedGoalsForChat,
  type GoalChatCriterionOption,
} from "../../evaluation/evaluationGoalContextChat";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";
import { Select } from "../ui/Select";
import { Textarea } from "../ui/Textarea";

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
};

export function EvaluationGoalContextMessageComposer({
  goals,
  isSending,
  onSend,
  disabledReason,
  variant = "default",
}: Props) {
  const sticky = variant === "sticky" || variant === "fullscreen";
  const lockedGoals = useMemo(() => listLockedGoalsForChat(goals), [goals]);
  const [goalId, setGoalId] = useState("");
  const [criterionId, setCriterionId] = useState("");
  const [draft, setDraft] = useState("");

  const selectedGoal =
    lockedGoals.find((goal) => goal.id === goalId) ?? null;
  const criterionOptions = useMemo(
    () => buildGoalChatCriterionOptions(selectedGoal),
    [selectedGoal],
  );
  const selectedCriterion: GoalChatCriterionOption | null =
    criterionOptions.find((option) => option.id === criterionId) ?? null;

  const canSend =
    Boolean(selectedGoal) &&
    Boolean(selectedCriterion) &&
    draft.trim().length >= 2 &&
    !isSending;

  const submit = () => {
    if (!selectedGoal || !selectedCriterion || !canSend) {
      return;
    }
    const goalChatContext = goalChatContextFromSelection(
      selectedGoal.id,
      selectedCriterion,
    );
    if (!goalChatContext) {
      return;
    }
    onSend({ content: draft.trim(), goalChatContext });
    setDraft("");
  };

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
      className={`shrink-0 space-y-3 ${sticky ? "px-1 py-3" : ""}`}
      dir="rtl"
    >
      <p className="rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-xs leading-6 text-text-secondary">
        چت آزاد نیست: ابتدا <strong className="text-text-primary">هدف</strong> و{" "}
        <strong className="text-text-primary">معیار</strong> را انتخاب کنید،
        سپس توضیح خود را بنویسید (ارزیاب و ارزیابی‌شونده هر دو همین قانون را
        دارند).
      </p>

      {disabledReason ? (
        <p className="rounded-xl border border-border/60 bg-surface/60 px-3 py-2.5 text-xs leading-6 text-text-secondary">
          {disabledReason}
        </p>
      ) : null}

      <label className="block text-xs font-semibold text-text-secondary">
        هدف عملکردی
        <Select
          className="mt-1 h-10 w-full rounded-xl border border-border bg-surface px-3 text-sm text-text-primary"
          value={goalId}
          onChange={(event) => {
            setGoalId(event.currentTarget.value);
            setCriterionId("");
          }}
          disabled={isSending}
        >
          <option value="">انتخاب هدف…</option>
          {lockedGoals.map((goal, index) => (
            <option key={goal.id} value={goal.id}>
              {toFarsiNumber(String(index + 1))}. {goal.title}
            </option>
          ))}
        </Select>
      </label>

      {selectedGoal && criterionOptions.length > 0 ? (
        <div>
          <p className="text-xs font-semibold text-text-secondary">
            معیار / سطح برای گفتگو
          </p>
          <ul className="mt-2 max-h-52 space-y-2 overflow-y-auto">
            {criterionOptions.map((option) => {
              const active = criterionId === option.id;
              return (
                <li key={option.id}>
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => setCriterionId(option.id)}
                    className={`w-full rounded-xl border p-3 text-right text-xs transition ${
                      active
                        ? "border-primary bg-primary/10 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/30"
                    }`}
                  >
                    <p className="font-bold text-primary">{option.label}</p>
                    <p className="mt-1 line-clamp-3 leading-5 text-text-secondary">
                      {option.description}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <label className="block text-xs font-semibold text-text-secondary">
        توضیح شما دربارهٔ این معیار
        <Textarea
          value={draft}
          maxLength={4000}
          rows={3}
          disabled={isSending || !selectedCriterion}
          onChange={(event) => setDraft(event.currentTarget.value)}
          placeholder={
            selectedCriterion
              ? "می‌خواهم دربارهٔ این معیار بگویم که…"
              : "ابتدا هدف و معیار را انتخاب کنید."
          }
          className="mt-1 min-h-[88px] rounded-xl border border-border bg-surface px-3 py-2 text-sm"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
        />
      </label>

      <Button
        type="button"
        disabled={!canSend}
        onClick={submit}
        className="h-10 w-full rounded-xl bg-primary text-sm font-semibold text-white disabled:opacity-50 sm:w-auto sm:px-6"
      >
        <Send className="size-4" aria-hidden="true" />
        ارسال دربارهٔ این معیار
      </Button>
    </div>
  );
}