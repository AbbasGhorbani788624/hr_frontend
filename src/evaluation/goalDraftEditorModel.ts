import type { EvaluationGoal, EvaluationGoalInput } from "./api";
import { toFarsiNumber } from "../utils/TofarsiNumber";

export type GoalDraft = EvaluationGoalInput & {
  clientKey: string;
};

export function toGoalDraft(goal: EvaluationGoal): GoalDraft {
  return {
    id: goal.id,
    clientKey: goal.id,
    title: goal.title,
    successCriteria: goal.successCriteria,
    ratingScale: goal.ratingScale,
  };
}

export function toGoalInputs(goals: GoalDraft[]): EvaluationGoalInput[] {
  return goals.map((draft) => ({
    ...(draft.id ? { id: draft.id } : {}),
    title: draft.title.trim(),
    successCriteria: draft.successCriteria.trim(),
    ratingScale: {
      levels: draft.ratingScale.levels.map((level) => ({
        ...level,
        label: level.label.trim(),
        description: level.description.trim(),
      })),
    },
  }));
}

export function validateSingleGoalInput(
  goal: EvaluationGoalInput,
  index: number,
): string | null {
  if (!goal.title || !goal.successCriteria) {
    return `عنوان و معیار موفقیت هدف ${toFarsiNumber(String(index + 1))} الزامی است.`;
  }
  const levels = goal.ratingScale.levels;
  if (
    levels.length !== 5 ||
    levels.some(
      (level) =>
        !Number.isInteger(level.score) ||
        level.score < 1 ||
        level.score > 5 ||
        !level.label ||
        !level.description,
    ) ||
    new Set(levels.map((level) => level.score)).size !== 5
  ) {
    return `مقیاس هدف ${toFarsiNumber(String(index + 1))} باید پنج سطح کامل و یکتا داشته باشد.`;
  }
  return null;
}

export function validateGoalInputs(goals: EvaluationGoalInput[]) {
  if (goals.length === 0) {
    return "حداقل یک هدف لازم است.";
  }
  if (goals.length > 20) {
    return "حداکثر ۲۰ هدف می‌توان ثبت کرد.";
  }

  for (const [index, goal] of goals.entries()) {
    const message = validateSingleGoalInput(goal, index);
    if (message) {
      return message;
    }
  }
  return null;
}

export function computeGoalReviewProgress(inputs: EvaluationGoalInput[]) {
  const total = inputs.length;
  let reviewed = 0;
  for (let index = 0; index < inputs.length; index += 1) {
    if (!validateSingleGoalInput(inputs[index]!, index)) {
      reviewed += 1;
    }
  }
  const needsReview = total - reviewed;
  const percent = total === 0 ? 0 : Math.round((reviewed / total) * 100);
  return { total, reviewed, needsReview, percent };
}

export function updateGoal(
  goals: GoalDraft[],
  clientKey: string,
  update: (goal: GoalDraft) => GoalDraft,
) {
  return goals.map((goal) =>
    goal.clientKey === clientKey ? update(goal) : goal,
  );
}

export function moveGoal(goals: GoalDraft[], index: number, direction: -1 | 1) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= goals.length) {
    return goals;
  }
  const nextGoals = [...goals];
  [nextGoals[index], nextGoals[nextIndex]] = [
    nextGoals[nextIndex]!,
    nextGoals[index]!,
  ];
  return nextGoals;
}

export function sortedRatingLevels(goal: GoalDraft) {
  return [...goal.ratingScale.levels].sort((a, b) => a.score - b.score);
}