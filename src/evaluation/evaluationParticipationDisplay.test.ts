import { describe, expect, it } from "vitest";
import type { EvaluationParticipationAssignment } from "./api";
import { resolveParticipationAction } from "./participationActionPolicy";
import {
  UNKNOWN_PARTICIPATION_CYCLE_GROUP_ID,
  assignmentSchedulePollIntervalMs,
  evaluationPhaseTimelineStatusLabel,
  findParticipationCycleGroup,
  formatCycleParticipationSummaryLines,
  groupParticipationAssignmentsByCycle,
  isUnknownParticipationCycleGroup,
  participationAssignmentCloseSummary,
  participationAssignmentRowTrackingHint,
  participationCycleGroupTitle,
  pickMostUrgentParticipationAction,
  pickPrimaryEvaluateeAssignment,
  resolveDefaultOpenParticipationArchiveCycleId,
  shouldShowParticipationRowDeadlineMeta,
  participationOverviewStatusMessage,
  summarizeCycleParticipationStatuses,
  summarizeParticipationForLens,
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

  it("places assignments without cycleId in unknown cycle group", () => {
    const row = assignment({
      id: "a-missing-cycle",
      cycleId: "placeholder",
      participationRole: "EVALUATEE",
      status: "COMPLETED",
    });
    const withoutCycle = { ...row };
    delete (withoutCycle as { cycleId?: string }).cycleId;

    const groups = groupParticipationAssignmentsByCycle([withoutCycle]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.cycleId).toBe(UNKNOWN_PARTICIPATION_CYCLE_GROUP_ID);
    expect(isUnknownParticipationCycleGroup(groups[0]!.cycleId)).toBe(true);
    expect(participationCycleGroupTitle(groups[0]!)).toBe("دوره نامشخص");
    expect(groups[0]?.totalCount).toBe(1);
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

const initialOpenTimeline = [
  {
    phase: "INITIAL" as const,
    status: "OPEN" as const,
    awaitingSchedule: false,
    opensAt: null,
    closesAt: "2026-12-01T00:00:00.000Z",
    closedAt: null,
    remainingMs: 86_400_000,
    expiredReason: null,
  },
];

function cycleFixture(
  partial: Partial<{
    id: string;
    cycleNumber: number;
    name: string;
    status: "ACTIVE" | "COMPLETED";
  }>,
) {
  return {
    id: partial.id ?? "c1",
    companyId: "co",
    cycleNumber: partial.cycleNumber ?? 1,
    name: partial.name ?? "دوره",
    description: null,
    purpose: null,
    status: partial.status ?? ("COMPLETED" as const),
    startDate: "2026-01-01",
    endDate: "2026-12-01",
    initialEndsAt: null,
    duringEndsAt: null,
    finalEndsAt: null,
    activatedAt: null,
    updatedAt: "2026-01-01",
  };
}

function evaluatorApproveGoalsFixture(
  id: string,
  cycleId: string,
): EvaluationParticipationAssignment {
  return assignment({
    id,
    cycleId,
    participationRole: "EVALUATOR",
    status: "ACTIVE",
    currentPhase: "INITIAL",
    phaseOverdue: false,
    goalsWorkflowStatus: "PENDING_APPROVAL",
    goalsSubmittedForAgreementAt: "2026-01-02T00:00:00.000Z",
    evaluatorGoalsApprovedAt: null,
    phaseTimeline: initialOpenTimeline,
  });
}

function evaluateePublishedResultFixture(
  id: string,
  cycleId: string,
  updatedAt: string,
): EvaluationParticipationAssignment {
  return assignment({
    id,
    cycleId,
    participationRole: "EVALUATEE",
    status: "COMPLETED",
    resultPublishedAt: "2026-06-01T12:00:00.000Z",
    updatedAt,
  } as Partial<EvaluationParticipationAssignment>);
}

describe("pickMostUrgentParticipationAction", () => {
  it("prefers operational ACTION_REQUIRED over evaluatee development-plan CTA", () => {
    const operational = evaluatorApproveGoalsFixture("operational", "c1");
    const published = evaluateePublishedResultFixture(
      "published",
      "c2",
      "2026-06-02T00:00:00.000Z",
    );

    const operationalState = resolveParticipationAction(operational, "evaluator");
    expect(operationalState.actionBucket).toBe("ACTION_REQUIRED");
    expect(operationalState.nextAction).toBe("APPROVE_GOALS");

    const publishedState = resolveParticipationAction(published, "evaluatee");
    expect(publishedState.actionBucket).toBe("ACTION_REQUIRED");
    expect(publishedState.nextAction).toBe("REQUEST_DEVELOPMENT_PLAN");

    const pick = pickMostUrgentParticipationAction([published, operational]);
    expect(pick?.assignment.id).toBe("operational");
    expect(pick?.lens).toBe("evaluator");
  });

  it("returns VIEW_RESULT when no operational ACTION_REQUIRED exists and dev plan is complete", () => {
    const published = evaluateePublishedResultFixture(
      "published-only",
      "c1",
      "2026-06-02T00:00:00.000Z",
    );
    Object.assign(published, {
      resultStatus: "PUBLISHED",
      developmentPlanStatus: "LOCKED",
      developmentPlanHasOpenProgress: false,
    });
    const state = resolveParticipationAction(published, "evaluatee");
    expect(state.nextAction).toBe("VIEW_RESULT");

    const pick = pickMostUrgentParticipationAction([published]);
    expect(pick?.assignment.id).toBe("published-only");
    expect(pick?.lens).toBe("evaluatee");
  });
});

describe("resolveDefaultOpenParticipationArchiveCycleId", () => {
  it("opens ACTIVE cycle group even when another group is newer", () => {
    const newerCompleted = assignment({
      id: "newer",
      cycleId: "c-new",
      participationRole: "EVALUATEE",
      status: "COMPLETED",
      cycle: cycleFixture({
        id: "c-new",
        cycleNumber: 3,
        name: "جدیدتر",
        status: "COMPLETED",
      }),
    });
    const activeArchive = assignment({
      id: "active",
      cycleId: "c-act",
      participationRole: "EVALUATEE",
      status: "CLOSED",
      cycle: cycleFixture({
        id: "c-act",
        cycleNumber: 1,
        name: "فعال",
        status: "ACTIVE",
      }),
    });

    const groups = groupParticipationAssignmentsByCycle([
      newerCompleted,
      activeArchive,
    ]);
    expect(resolveDefaultOpenParticipationArchiveCycleId(groups)).toBe("c-act");
  });

  it("opens newest group when no ACTIVE cycle exists among archives", () => {
    const older = assignment({
      id: "old",
      cycleId: "c-old",
      participationRole: "EVALUATEE",
      status: "COMPLETED",
      cycle: cycleFixture({
        id: "c-old",
        cycleNumber: 1,
        name: "قدیم",
        status: "COMPLETED",
      }),
    });
    const newer = assignment({
      id: "new",
      cycleId: "c-new",
      participationRole: "EVALUATEE",
      status: "COMPLETED",
      cycle: cycleFixture({
        id: "c-new",
        cycleNumber: 2,
        name: "جدید",
        status: "COMPLETED",
      }),
    });

    const groups = groupParticipationAssignmentsByCycle([older, newer]);
    expect(groups[0]?.cycleId).toBe("c-new");
    expect(resolveDefaultOpenParticipationArchiveCycleId(groups)).toBe("c-new");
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

describe("assignmentSchedulePollIntervalMs", () => {
  it("does not poll when assignment is missing", () => {
    expect(assignmentSchedulePollIntervalMs(undefined)).toBe(false);
  });

  it("polls when awaitingSchedule is set on timeline", () => {
    expect(
      assignmentSchedulePollIntervalMs({
        status: "ACTIVE",
        phaseOverdue: false,
        phaseTimeline: [
          {
            phase: "FINAL",
            status: "PENDING",
            awaitingSchedule: true,
            opensAt: "2026-01-01T00:00:00.000Z",
            closesAt: null,
            closedAt: null,
            remainingMs: null,
            expiredReason: null,
          },
        ],
      } as EvaluationParticipationAssignment),
    ).toBe(60_000);
  });
});

describe("formatStoppedAssignmentCloseReason", () => {
  it("prefers detail then enum label", async () => {
    const { formatStoppedAssignmentCloseReason } = await import(
      "./evaluationParticipationDisplay"
    );
    expect(
      formatStoppedAssignmentCloseReason("OTHER", "توضیح سفارشی"),
    ).toBe("توضیح سفارشی");
    expect(formatStoppedAssignmentCloseReason("ADMIN_CANCELLED", null)).toBe(
      "لغو توسط مدیر شرکت",
    );
  });
});

describe("participationAssignmentCloseSummary", () => {
  it("uses backend closeReasonDetail when present", () => {
    expect(
      participationAssignmentCloseSummary({
        closeReason: "PHASE_TASKS_INCOMPLETE",
        closeReasonDetail: "مهلت مرحله نهایی: فرم نهایی ارسال نشده بود",
      }),
    ).toBe("مهلت مرحله نهایی: فرم نهایی ارسال نشده بود");
  });

  it("falls back to neutral copy when no close detail exists", () => {
    expect(
      participationAssignmentCloseSummary({
        closeReason: null,
        closeReasonDetail: null,
      }),
    ).toBe("این تخصیص بسته شده است");
  });
});

describe("participationAssignmentRowTrackingHint", () => {
  it("shows completed hint from action state for archives", () => {
    expect(
      participationAssignmentRowTrackingHint(
        { status: "COMPLETED" },
        { actionHint: "این تخصیص به پایان رسیده است." },
      ),
    ).toBe("این تخصیص به پایان رسیده است.");
  });

  it("prefers close summary for closed assignments", () => {
    expect(
      participationAssignmentRowTrackingHint(
        {
          status: "CLOSED",
          closeReasonDetail: "مهلت مرحله نهایی: فرم نهایی ارسال نشده بود",
        },
        { actionHint: "این تخصیص بسته شده است" },
      ),
    ).toBe("مهلت مرحله نهایی: فرم نهایی ارسال نشده بود");
  });
});

describe("shouldShowParticipationRowDeadlineMeta", () => {
  it("hides deadline row for completed archive cards with a status hint", () => {
    expect(
      shouldShowParticipationRowDeadlineMeta(
        { status: "COMPLETED" },
        "این تخصیص به پایان رسیده است.",
        true,
      ),
    ).toBe(false);
  });
});

describe("summarizeParticipationForLens", () => {
  it("scopes counts to the selected participation role", () => {
    const items = [
      assignment({
        id: "a1",
        cycleId: "c1",
        participationRole: "EVALUATEE",
        status: "ACTIVE",
      }),
      assignment({
        id: "a2",
        cycleId: "c1",
        participationRole: "EVALUATOR",
        status: "COMPLETED",
      }),
    ];
    const evaluatee = summarizeParticipationForLens(items, "evaluatee");
    expect(evaluatee.totalInRole).toBe(1);
    expect(evaluatee.active).toBe(1);
    const evaluator = summarizeParticipationForLens(items, "evaluator");
    expect(evaluator.archives).toBe(1);
    expect(evaluator.completed).toBe(1);
  });
});

describe("participationOverviewStatusMessage", () => {
  it("mentions waiting assignments when there is no action required", () => {
    const summary = {
      active: 1,
      completed: 0,
      closed: 0,
      actionRequired: 0,
      waiting: 1,
      archives: 0,
      totalInRole: 1,
    };
    const copy = participationOverviewStatusMessage(summary);
    expect(copy.situation).toBe("WAITING_ONLY");
    expect(copy.message).toMatch(/انتظار/);
  });
});

describe("evaluationPhaseTimelineStatusLabel", () => {
  it("shows system processing copy when schedule is pending", () => {
    expect(
      evaluationPhaseTimelineStatusLabel(
        {
          phase: "FINAL",
          status: "PENDING",
          awaitingSchedule: true,
          opensAt: null,
          closesAt: null,
          closedAt: null,
          remainingMs: null,
          expiredReason: null,
        },
        "PENDING",
      ),
    ).toBe("در انتظار پردازش سیستم");
  });
});