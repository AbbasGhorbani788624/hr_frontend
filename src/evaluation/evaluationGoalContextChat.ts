import type { EvaluationGoal, EvaluationSelfAssessment } from "./api";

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

export const SELF_ASSESSMENT_SUPPLEMENTARY_NOTE_QUESTION_ID =
  "self_assessment_supplementary_note";

export function listLockedGoalsForChat(goals: EvaluationGoal[]) {
  return goals.filter((goal) => goal.status === "LOCKED");
}

/** تحلیل رسمی خودارزیابی آماده است و گفتگوی معیارمحور مجاز است. */
export function isSelfAssessmentAnalysisReadyForGoalChat(
  assessment: EvaluationSelfAssessment | null | undefined,
) {
  if (!assessment || assessment.displayStatus === "NOT_STARTED") {
    return false;
  }
  if (
    assessment.analysisPending ||
    assessment.analysisError ||
    assessment.analysisChatPostError
  ) {
    return false;
  }
  return Boolean(assessment.analysis) || assessment.displayStatus === "ANALYZED";
}

export function selfAssessmentGoalChatBlockedReason(
  assessment: EvaluationSelfAssessment | null | undefined,
): string | undefined {
  if (!assessment || assessment.displayStatus === "NOT_STARTED") {
    return undefined;
  }
  if (isSelfAssessmentAnalysisReadyForGoalChat(assessment)) {
    return undefined;
  }
  if (assessment.analysisPending) {
    return "تحلیل هوش مصنوعی در حال انجام است؛ پس از آماده شدن می‌توانید معیار انتخاب کنید و گفتگو کنید.";
  }
  if (assessment.analysisError || assessment.analysisChatPostError) {
    return "پس از رفع خطای تحلیل یا نمایش پاسخ در گفتگو، گفتگوی معیارمحور فعال می‌شود.";
  }
  if (assessment.displayStatus === "DRAFT") {
    return undefined;
  }
  if (assessment.displayStatus === "SUBMITTED") {
    return "پس از تحلیل هوش مصنوعی می‌توانید دربارهٔ هر معیار گفتگو کنید.";
  }
  return "پس از تحلیل خودارزیابی، گفتگوی معیارمحور فعال می‌شود.";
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