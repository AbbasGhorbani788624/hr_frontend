import { describe, expect, it } from "vitest";
import type { EvaluationParticipationAssignment } from "./api";
import {
  findParticipationCycleGroup,
  formatCycleParticipationSummaryLines,
  groupParticipationAssignmentsByCycle,
  pickPrimaryEvaluateeAssignment,
  summarizeCycleParticipationStatuses,
} from "./evaluationParticipationDisplay";

function assignment(
  partial: Partial<EvaluationParticipationAssignment> &
    Pick<EvaluationParticipationAssignment, "id" | "cycleId" | "participationRole">,
): EvaluationParticipationAssignment {
  return {
    status: "ACTIVE",
    relationship: "PEER",
    currentPhase: "INITIAL",
    evaluateeEmployeeId: "ev1",
    evaluatorEmployeeId: "er1",
    evaluatorExternalContactId: null,
    phaseOverdue: false,
    ...partial,
  } as EvaluationParticipationAssignment;
}

describe("groupParticipationAssignmentsByCycle", () => {
  it("groups by cycleId without duplicating cycles", () => {
    const items = [
      assignment({
        id: "a1",
        cycleId: "c1",
        participationRole: "EVALUATOR",
        status: "COMPLETED",
      }),
      assignment({
        id: "a2",
        cycleId: "c1",
        participationRole: "EVALUATEE",
        status: "CLOSED",
      }),
      assignment({
        id: "a1",
        cycleId: "c1",
        participationRole: "EVALUATOR",
        status: "COMPLETED",
      }),
    ];

    const groups = groupParticipationAssignmentsByCycle(items);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.evaluatorCount).toBe(1);
    expect(groups[0]?.evaluateeCount).toBe(1);
    expect(groups[0]?.totalCount).toBe(2);
  });

  it("aggregates status counts across all assignments in the cycle", () => {
    const items = [
      assignment({
        id: "a1",
        cycleId: "c1",
        participationRole: "EVALUATOR",
        status: "COMPLETED",
      }),
      assignment({
        id: "a2",
        cycleId: "c1",
        participationRole: "EVALUATOR",
        status: "CLOSED",
      }),
    ];

    const group = findParticipationCycleGroup(
      groupParticipationAssignmentsByCycle(items),
      "c1",
    );
    expect(group?.statusCounts).toEqual(
      summarizeCycleParticipationStatuses(items),
    );
    expect(formatCycleParticipationSummaryLines(group!.statusCounts)).toEqual([
      "۱ تخصیص تکمیل‌شده",
      "۱ تخصیص ناقص",
    ]);
  });
});

describe("pickPrimaryEvaluateeAssignment", () => {
  const activeCycle = {
    id: "c1",
    companyId: "co",
    cycleNumber: 1,
    name: "Active",
    description: null,
    purpose: null,
    status: "ACTIVE" as const,
    startDate: "2026-01-01",
    endDate: "2026-12-01",
    initialEndsAt: "2026-02-01",
    duringEndsAt: "2026-06-01",
    finalEndsAt: "2026-11-01",
    activatedAt: null,
    updatedAt: "2026-01-01",
  };

  it("prefers actionable assignment in active cycle over closed", () => {
    const closed = assignment({
      id: "old",
      cycleId: "c1",
      participationRole: "EVALUATEE",
      status: "CLOSED",
      cycle: activeCycle,
    });
    const open = assignment({
      id: "open",
      cycleId: "c1",
      participationRole: "EVALUATEE",
      status: "ACTIVE",
      cycle: activeCycle,
    });
    expect(
      pickPrimaryEvaluateeAssignment([closed, open], closed)?.id,
    ).toBe("open");
  });
});