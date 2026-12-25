import { describe, expect, it } from "vitest";
import {
  computeGoalReviewProgress,
  toGoalInputs,
  validateGoalInputs,
  type GoalDraft,
} from "./goalDraftEditorModel";

const sampleScale = {
  levels: [1, 2, 3, 4, 5].map((score) => ({
    score,
    label: `سطح ${score}`,
    description: `توضیح سطح ${score}`,
  })),
};

function draft(partial: Partial<GoalDraft> & Pick<GoalDraft, "clientKey">): GoalDraft {
  return {
    title: "هدف نمونه",
    successCriteria: "معیار نمونه",
    ratingScale: sampleScale,
    ...partial,
  };
}

describe("goalDraftEditorModel", () => {
  it("validateGoalInputs matches prior rules", () => {
    const goals = toGoalInputs([draft({ clientKey: "a" })]);
    expect(validateGoalInputs(goals)).toBeNull();
  });

  it("computeGoalReviewProgress counts complete drafts", () => {
    const inputs = toGoalInputs([
      draft({ clientKey: "a" }),
      draft({ clientKey: "b", title: "" }),
    ]);
    const progress = computeGoalReviewProgress(inputs);
    expect(progress.total).toBe(2);
    expect(progress.reviewed).toBe(1);
    expect(progress.needsReview).toBe(1);
    expect(progress.percent).toBe(50);
  });
});