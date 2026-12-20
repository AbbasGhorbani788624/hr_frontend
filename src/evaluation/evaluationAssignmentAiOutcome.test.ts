import { describe, expect, it } from "vitest";
import {
  ASSIGNMENT_AI_ERROR_CATEGORIES,
  ASSIGNMENT_AI_OUTCOMES,
  formatAiRunSupportId,
  isSelfAssessmentAiProviderFailure,
  isSelfAssessmentFormCreated,
} from "./evaluationAssignmentAiOutcome";

describe("evaluationAssignmentAiOutcome", () => {
  it("isSelfAssessmentFormCreated requires FORM_CREATED without provider error", () => {
    expect(
      isSelfAssessmentFormCreated({
        outcome: ASSIGNMENT_AI_OUTCOMES.FORM_CREATED,
        providerError: false,
      }),
    ).toBe(true);
    expect(
      isSelfAssessmentFormCreated({
        outcome: ASSIGNMENT_AI_OUTCOMES.FORM_CREATED,
        providerError: true,
      }),
    ).toBe(false);
  });

  it("isSelfAssessmentAiProviderFailure detects AI_FAILED outcome", () => {
    expect(
      isSelfAssessmentAiProviderFailure({
        outcome: ASSIGNMENT_AI_OUTCOMES.AI_FAILED,
        errorCategory: ASSIGNMENT_AI_ERROR_CATEGORIES.AI_PROVIDER,
        providerError: true,
      }),
    ).toBe(true);
  });

  it("formatAiRunSupportId shortens uuid tail", () => {
    const id = "9971fb22-eecf-4e0c-842a-f6bc9acff734";
    expect(formatAiRunSupportId(id)).toBe("…9acff734");
  });
});