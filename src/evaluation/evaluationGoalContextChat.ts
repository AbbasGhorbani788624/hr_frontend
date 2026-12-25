import type { EvaluationGoal } from "./api";

export type GoalChatCriterionKind = "SUCCESS" | "LEVEL";

export type GoalChatContextPayload = {
  goalId: string;
  criterionKind: GoalChatCriterionKind;
  levelScore?: number;
};

export type GoalChatCriterionOption = {
  id: string;
  kind: GoalChatCriterionKind;
  levelScore?: number;
  label: string;
  description: string;
};

export function listLockedGoalsForChat(goals: EvaluationGoal[]) {
  return goals.filter((goal) => goal.status === "LOCKED");
}

export function buildGoalChatCriterionOptions(
  goal: EvaluationGoal | null | undefined,
): GoalChatCriterionOption[] {
  if (!goal) {
    return [];
  }
  const options: GoalChatCriterionOption[] = [];
  const success = String(goal.successCriteria ?? "").trim();
  if (success) {
    options.push({
      id: `${goal.id}:success`,
      kind: "SUCCESS",
      label: "معیار موفقیت (کلی)",
      description: success,
    });
  }
  for (const level of goal.ratingScale?.levels ?? []) {
    options.push({
      id: `${goal.id}:level:${level.score}`,
      kind: "LEVEL",
      levelScore: level.score,
      label: `${level.score}. ${level.label}`,
      description: level.description,
    });
  }
  return options;
}

export function goalChatContextFromSelection(
  goalId: string,
  criterion: GoalChatCriterionOption | null,
): GoalChatContextPayload | null {
  if (!goalId || !criterion) {
    return null;
  }
  if (criterion.kind === "SUCCESS") {
    return { goalId, criterionKind: "SUCCESS" };
  }
  if (
    criterion.kind === "LEVEL" &&
    typeof criterion.levelScore === "number"
  ) {
    return {
      goalId,
      criterionKind: "LEVEL",
      levelScore: criterion.levelScore,
    };
  }
  return null;
}