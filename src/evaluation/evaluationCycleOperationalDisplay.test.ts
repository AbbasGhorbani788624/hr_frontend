import { describe, expect, it } from "vitest";
import {
  allCyclePhaseDeadlinesPassed,
  resolveEvaluationCycleOperationalDisplay,
  resolveEvaluationCycleOperationalDisplayForCycle,
} from "./evaluationCycleOperationalDisplay";

const future = "2030-01-01T12:00:00.000Z";
const pastInitial = "2020-01-01T12:00:00.000Z";
const pastDuring = "2020-06-01T12:00:00.000Z";
const pastFinal = "2020-12-01T12:00:00.000Z";
const nowMs = new Date("2025-01-01T12:00:00.000Z").getTime();

const datesFuture = {
  initialEndsAt: future,
  duringEndsAt: future,
  finalEndsAt: future,
};

const datesPast = {
  initialEndsAt: pastInitial,
  duringEndsAt: pastDuring,
  finalEndsAt: pastFinal,
};

describe("resolveEvaluationCycleOperationalDisplay", () => {
  it("returns null for COMPLETED cycle", () => {
    expect(
      resolveEvaluationCycleOperationalDisplay({
        cycleStatus: "COMPLETED",
        ...datesPast,
        operational: {
          openAssignmentCount: 0,
          terminalAssignmentCount: 2,
          awaitingPublishCount: 0,
          allPhaseDeadlinesPassed: true,
          allAssignmentsTerminal: true,
        },
        nowMs,
      }),
    ).toBeNull();
  });

  it("ACTIVE with final deadline in future shows in progress", () => {
    const display = resolveEvaluationCycleOperationalDisplay({
      cycleStatus: "ACTIVE",
      ...datesFuture,
      operational: {
        openAssignmentCount: 2,
        terminalAssignmentCount: 0,
        awaitingPublishCount: 0,
        allPhaseDeadlinesPassed: false,
        allAssignmentsTerminal: false,
      },
      totals: { active: 2, completed: 0, closed: 0, incomplete: 0, assignmentCount: 2 },
      nowMs,
    });
    expect(display?.kind).toBe("IN_PROGRESS");
    expect(display?.label).toBe("در حال برگزاری");
  });

  it("ACTIVE with all deadlines past and open assignments shows deadline ended", () => {
    const display = resolveEvaluationCycleOperationalDisplay({
      cycleStatus: "ACTIVE",
      ...datesPast,
      operational: {
        openAssignmentCount: 1,
        terminalAssignmentCount: 1,
        awaitingPublishCount: 0,
        allPhaseDeadlinesPassed: true,
        allAssignmentsTerminal: false,
      },
      totals: { active: 1, completed: 1, closed: 0, incomplete: 0, assignmentCount: 2 },
      nowMs,
    });
    expect(display?.kind).toBe("EVALUATION_DEADLINE_ENDED");
    expect(display?.finalPhaseDeadlineEnded).toBe(true);
  });

  it("ACTIVE with submitted unpublished final forms shows awaiting publish", () => {
    const display = resolveEvaluationCycleOperationalDisplay({
      cycleStatus: "ACTIVE",
      ...datesPast,
      operational: {
        openAssignmentCount: 1,
        terminalAssignmentCount: 0,
        awaitingPublishCount: 1,
        allPhaseDeadlinesPassed: true,
        allAssignmentsTerminal: false,
      },
      totals: { active: 1, completed: 0, closed: 0, incomplete: 0, assignmentCount: 1 },
      nowMs,
    });
    expect(display?.kind).toBe("AWAITING_ANALYSIS_PUBLISH");
    expect(display?.label).toBe("در انتظار تحلیل و انتشار نتایج");
  });

  it("ACTIVE with mixed open states falls back to completing assignments", () => {
    const display = resolveEvaluationCycleOperationalDisplay({
      cycleStatus: "ACTIVE",
      initialEndsAt: pastInitial,
      duringEndsAt: future,
      finalEndsAt: future,
      operational: {
        openAssignmentCount: 2,
        terminalAssignmentCount: 0,
        awaitingPublishCount: 0,
        allPhaseDeadlinesPassed: false,
        allAssignmentsTerminal: false,
      },
      totals: { active: 2, completed: 0, closed: 0, incomplete: 0, assignmentCount: 2 },
      nowMs,
    });
    expect(display?.kind).toBe("IN_PROGRESS");
  });

  it("ACTIVE with open assignments and incomplete schedule uses neutral on list-style input", () => {
    const display = resolveEvaluationCycleOperationalDisplay({
      cycleStatus: "ACTIVE",
      initialEndsAt: pastInitial,
      duringEndsAt: null,
      finalEndsAt: null,
      nowMs,
    });
    expect(display?.kind).toBe("NEUTRAL_IN_PROGRESS");
    expect(display?.label).toBe("در جریان");
  });

  it("ACTIVE but all assignments terminal shows anomaly", () => {
    const display = resolveEvaluationCycleOperationalDisplay({
      cycleStatus: "ACTIVE",
      ...datesPast,
      operational: {
        openAssignmentCount: 0,
        terminalAssignmentCount: 3,
        awaitingPublishCount: 0,
        allPhaseDeadlinesPassed: true,
        allAssignmentsTerminal: true,
      },
      totals: { active: 0, completed: 2, closed: 1, incomplete: 1, assignmentCount: 3 },
      nowMs,
    });
    expect(display?.kind).toBe("ANOMALY_ALL_TERMINAL_BUT_ACTIVE");
  });

  it("awaiting publish takes priority over deadline ended", () => {
    const display = resolveEvaluationCycleOperationalDisplay({
      cycleStatus: "ACTIVE",
      ...datesPast,
      operational: {
        openAssignmentCount: 1,
        terminalAssignmentCount: 0,
        awaitingPublishCount: 1,
        allPhaseDeadlinesPassed: true,
        allAssignmentsTerminal: false,
      },
      nowMs,
    });
    expect(display?.kind).toBe("AWAITING_ANALYSIS_PUBLISH");
  });
});

describe("list and detail parity", () => {
  const awaitingOperational = {
    openAssignmentCount: 1,
    terminalAssignmentCount: 1,
    awaitingPublishCount: 1,
    allPhaseDeadlinesPassed: true,
    allAssignmentsTerminal: false,
  };

  const cycleBase = {
    status: "ACTIVE" as const,
    ...datesPast,
    operationalSummary: awaitingOperational,
  };

  it("list path and detail path match for awaiting publish", () => {
    const fromList = resolveEvaluationCycleOperationalDisplayForCycle(cycleBase);
    const fromDetail = resolveEvaluationCycleOperationalDisplayForCycle(
      { ...cycleBase, operationalSummary: undefined },
      {
        operational: awaitingOperational,
        totals: {
          active: 1,
          completed: 1,
          closed: 0,
          incomplete: 0,
          assignmentCount: 2,
        },
      },
    );
    expect(fromList?.kind).toBe("AWAITING_ANALYSIS_PUBLISH");
    expect(fromDetail?.kind).toBe("AWAITING_ANALYSIS_PUBLISH");
    expect(fromList?.label).toBe(fromDetail?.label);
  });
});

describe("allCyclePhaseDeadlinesPassed", () => {
  it("returns null when dates are incomplete", () => {
    expect(
      allCyclePhaseDeadlinesPassed(
        { initialEndsAt: pastInitial, duringEndsAt: null, finalEndsAt: pastFinal },
        nowMs,
      ),
    ).toBeNull();
  });
});