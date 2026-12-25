import { describe, expect, it } from "vitest";
import { arePerformanceGoalsAgreed } from "./evaluationAssignmentInitialPhase";

describe("arePerformanceGoalsAgreed", () => {
  it("returns true when tri-party approved and all goals are locked", () => {
    expect(
      arePerformanceGoalsAgreed({
        assignmentId: "a1",
        goalsSubmittedForAgreementAt: "2026-01-01T00:00:00.000Z",
        evaluateeGoalsApprovedAt: "2026-01-02T00:00:00.000Z",
        evaluatorGoalsApprovedAt: "2026-01-02T00:00:00.000Z",
        companyAdminGoalsApprovedAt: "2026-01-02T00:00:00.000Z",
        hasAiSuggestion: true,
        goalCounts: { LOCKED: 3 },
        assignmentStatus: "ACTIVE",
        currentPhase: "INITIAL",
      }),
    ).toBe(true);
  });

  it("returns false when only one party approved", () => {
    expect(
      arePerformanceGoalsAgreed({
        assignmentId: "a1",
        goalsSubmittedForAgreementAt: "2026-01-01T00:00:00.000Z",
        evaluateeGoalsApprovedAt: "2026-01-02T00:00:00.000Z",
        evaluatorGoalsApprovedAt: null,
        hasAiSuggestion: true,
        goalCounts: { PENDING_AGREEMENT: 3 },
        assignmentStatus: "ACTIVE",
        currentPhase: "INITIAL",
      }),
    ).toBe(false);
  });
});