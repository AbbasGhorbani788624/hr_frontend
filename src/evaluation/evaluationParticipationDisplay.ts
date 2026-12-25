import type {
  EvaluationCycle,
  EvaluationParticipationAssignment,
  EvaluationPhaseDisplayStatus,
  EvaluationPhaseTimelineItem,
} from "./api";
import { toFarsiNumber } from "../utils/TofarsiNumber";

const phaseLabels: Record<string, string> = {
  INITIAL: "آغاز دوره",
  DURING: "حین دوره",
  FINAL: "ارزیابی پایانی",
};

const cycleStatusLabels: Record<string, string> = {
  DRAFT: "پیش‌نویس",
  ACTIVE: "فعال",
  COMPLETED: "پایان دوره",
};

const assignmentStatusLabels: Record<string, string> = {
  PENDING: "در انتظار شروع",
  ACTIVE: "در جریان",
  CLOSED: "بسته‌شده",
  COMPLETED: "پایان دوره",
  CANCELLED: "لغو‌شده",
};

const phaseDisplayLabels: Record<EvaluationPhaseDisplayStatus, string> = {
  PENDING: "در انتظار شروع",
  OPEN: "مرحله فعلی",
  COMPLETED: "پایان دوره",
  EXPIRED: "انجام‌نشده / منقضی‌شده",
};

export function evaluationPhaseLabel(phase: string | null | undefined) {
  if (!phase) {
    return "در انتظار شروع";
  }
  return phaseLabels[phase] ?? phase;
}

export function evaluationCycleStatusLabel(status: string | undefined) {
  if (!status) {
    return "—";
  }
  return cycleStatusLabels[status] ?? status;
}

export function evaluationCycleStatusBadgeClass(status: string | undefined) {
  switch (status) {
    case "ACTIVE":
      return "bg-success/15 text-success";
    case "COMPLETED":
      return " text-text-secondary  ";
    case "DRAFT":
      return "bg-warning/15 text-warning";
    default:
      return "bg-background text-text-secondary  ";
  }
}

export type CycleParticipationStatusCounts = {
  completedCount: number;
  incompleteCount: number;
  inProgressCount: number;
  overdueCount: number;
};

export type EvaluationParticipationCycleGroup = {
  cycleId: string;
  cycle: EvaluationCycle | null;
  assignments: EvaluationParticipationAssignment[];
  evaluatorAssignments: EvaluationParticipationAssignment[];
  evaluateeAssignments: EvaluationParticipationAssignment[];
  evaluatorCount: number;
  evaluateeCount: number;
  totalCount: number;
  statusCounts: CycleParticipationStatusCounts;
};

function dedupeParticipationAssignments(
  items: EvaluationParticipationAssignment[],
): EvaluationParticipationAssignment[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });
}

export function summarizeCycleParticipationStatuses(
  assignments: EvaluationParticipationAssignment[],
): CycleParticipationStatusCounts {
  const counts: CycleParticipationStatusCounts = {
    completedCount: 0,
    incompleteCount: 0,
    inProgressCount: 0,
    overdueCount: 0,
  };

  for (const assignment of assignments) {
    if (assignment.status === "COMPLETED") {
      counts.completedCount += 1;
    } else if (assignment.status === "CLOSED") {
      counts.incompleteCount += 1;
    } else {
      counts.inProgressCount += 1;
    }
    if (
      assignment.phaseOverdue &&
      assignment.status !== "CLOSED" &&
      assignment.status !== "COMPLETED"
    ) {
      counts.overdueCount += 1;
    }
  }

  return counts;
}

export function formatCycleParticipationSummaryLines(
  counts: CycleParticipationStatusCounts,
): string[] {
  const lines: string[] = [];
  if (counts.completedCount > 0) {
    lines.push(
      `${toFarsiNumber(String(counts.completedCount))} تخصیص تکمیل‌شده`,
    );
  }
  if (counts.incompleteCount > 0) {
    lines.push(
      `${toFarsiNumber(String(counts.incompleteCount))} تخصیص ناقص`,
    );
  }
  if (counts.inProgressCount > 0) {
    lines.push(
      `${toFarsiNumber(String(counts.inProgressCount))} تخصیص در جریان`,
    );
  }
  if (counts.overdueCount > 0) {
    lines.push(
      `${toFarsiNumber(String(counts.overdueCount))} مورد با مهلت گذشته`,
    );
  }
  return lines;
}

const cycleStatusSortRank: Record<string, number> = {
  ACTIVE: 0,
  DRAFT: 1,
  COMPLETED: 2,
};

function compareParticipationCycleGroups(
  a: EvaluationParticipationCycleGroup,
  b: EvaluationParticipationCycleGroup,
) {
  const statusA = a.cycle?.status ?? "COMPLETED";
  const statusB = b.cycle?.status ?? "COMPLETED";
  const rankDiff =
    (cycleStatusSortRank[statusA] ?? 3) - (cycleStatusSortRank[statusB] ?? 3);
  if (rankDiff !== 0) {
    return rankDiff;
  }
  const numA = a.cycle?.cycleNumber ?? 0;
  const numB = b.cycle?.cycleNumber ?? 0;
  if (numB !== numA) {
    return numB - numA;
  }
  const endA = a.cycle?.endDate ? Date.parse(a.cycle.endDate) : 0;
  const endB = b.cycle?.endDate ? Date.parse(b.cycle.endDate) : 0;
  return endB - endA;
}

export function groupParticipationAssignmentsByCycle(
  assignments: EvaluationParticipationAssignment[],
): EvaluationParticipationCycleGroup[] {
  const byCycleId = new Map<string, EvaluationParticipationAssignment[]>();

  for (const assignment of assignments) {
    const cycleId = assignment.cycleId || assignment.cycle?.id;
    if (!cycleId) {
      continue;
    }
    const bucket = byCycleId.get(cycleId) ?? [];
    bucket.push(assignment);
    byCycleId.set(cycleId, bucket);
  }

  const groups: EvaluationParticipationCycleGroup[] = [];
  for (const [cycleId, rawItems] of byCycleId) {
    const assignmentsForCycle = dedupeParticipationAssignments(rawItems);
    const evaluatorAssignments = assignmentsForCycle.filter(
      (item) => item.participationRole === "EVALUATOR",
    );
    const evaluateeAssignments = assignmentsForCycle.filter(
      (item) => item.participationRole === "EVALUATEE",
    );
    const cycle =
      assignmentsForCycle.find((item) => item.cycle)?.cycle ?? null;
    const statusCounts = summarizeCycleParticipationStatuses(assignmentsForCycle);

    groups.push({
      cycleId,
      cycle,
      assignments: assignmentsForCycle,
      evaluatorAssignments,
      evaluateeAssignments,
      evaluatorCount: evaluatorAssignments.length,
      evaluateeCount: evaluateeAssignments.length,
      totalCount: assignmentsForCycle.length,
      statusCounts,
    });
  }

  return groups.sort(compareParticipationCycleGroups);
}

export function findParticipationCycleGroup(
  groups: EvaluationParticipationCycleGroup[],
  cycleId: string,
): EvaluationParticipationCycleGroup | undefined {
  return groups.find((group) => group.cycleId === cycleId);
}

export function isEvaluateeAssignmentActionable(
  assignment: EvaluationParticipationAssignment,
): boolean {
  return (
    assignment.status !== "CLOSED" &&
    assignment.status !== "COMPLETED" &&
    assignment.status !== "CANCELLED"
  );
}

function evaluateeHeroPriority(assignment: EvaluationParticipationAssignment) {
  let score = 0;
  if (assignment.cycle?.status === "ACTIVE") {
    score += 100;
  }
  if (isEvaluateeAssignmentActionable(assignment)) {
    score += 50;
  }
  if (assignment.phaseOverdue) {
    score += 25;
  }
  if (assignment.status === "ACTIVE") {
    score += 15;
  }
  if (assignment.status === "PENDING") {
    score += 10;
  }
  return score;
}

/** Picks the evaluatee assignment to feature in “وضعیت فعلی من” (action-first). */
export function pickPrimaryEvaluateeAssignment(
  assignments: EvaluationParticipationAssignment[],
  serverPrimary: EvaluationParticipationAssignment | null,
): EvaluationParticipationAssignment | null {
  if (!assignments.length) {
    return null;
  }

  const actionable = assignments.filter(isEvaluateeAssignmentActionable);
  const pool = actionable.length > 0 ? actionable : assignments;

  const ranked = [...pool].sort(
    (a, b) => evaluateeHeroPriority(b) - evaluateeHeroPriority(a),
  );

  if (
    serverPrimary &&
    pool.some((item) => item.id === serverPrimary.id) &&
    evaluateeHeroPriority(serverPrimary) >= evaluateeHeroPriority(ranked[0]!)
  ) {
    return serverPrimary;
  }

  return ranked[0] ?? null;
}

/** Assignments shown in the hero switcher (same cycle as hero, or all actionable). */
export type ParticipationCycleStatusFilter = "ALL" | "ACTIVE" | "COMPLETED";

const PARTICIPATION_CYCLES_PAGE_SIZE = 10;
const PARTICIPATION_ASSIGNMENTS_PAGE_SIZE = 10;

export function getParticipationCyclesPageSize() {
  return PARTICIPATION_CYCLES_PAGE_SIZE;
}

export function getParticipationAssignmentsPageSize() {
  return PARTICIPATION_ASSIGNMENTS_PAGE_SIZE;
}

export function assignmentParticipationSortTimestamp(
  assignment: EvaluationParticipationAssignment,
): number {
  const row = assignment as EvaluationParticipationAssignment & {
    updatedAt?: string;
    createdAt?: string;
  };
  const value =
    row.updatedAt ?? assignment.closedAt ?? row.createdAt ?? null;
  return value ? Date.parse(value) : 0;
}

export function sortParticipationAssignmentsNewestFirst(
  assignments: EvaluationParticipationAssignment[],
): EvaluationParticipationAssignment[] {
  return [...assignments].sort(
    (a, b) =>
      assignmentParticipationSortTimestamp(b) -
      assignmentParticipationSortTimestamp(a),
  );
}

export function filterParticipationCycleGroups(
  groups: EvaluationParticipationCycleGroup[],
  options: {
    searchQuery: string;
    statusFilter: ParticipationCycleStatusFilter;
  },
): EvaluationParticipationCycleGroup[] {
  const query = options.searchQuery.trim().toLowerCase();
  return groups.filter((group) => {
    if (options.statusFilter === "ACTIVE" && group.cycle?.status !== "ACTIVE") {
      return false;
    }
    if (
      options.statusFilter === "COMPLETED" &&
      group.cycle?.status !== "COMPLETED"
    ) {
      return false;
    }
    if (!query) {
      return true;
    }
    const name = group.cycle?.name ?? "";
    return name.toLowerCase().includes(query);
  });
}

export function paginateParticipationCycleGroups<T>(
  items: T[],
  page: number,
  pageSize = PARTICIPATION_CYCLES_PAGE_SIZE,
): {
  pageItems: T[];
  safePage: number;
  totalPages: number;
  total: number;
} {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    pageItems: items.slice(start, start + pageSize),
    safePage,
    totalPages,
    total,
  };
}

export function evaluateeAssignmentsForHeroSwitcher(
  assignments: EvaluationParticipationAssignment[],
  hero: EvaluationParticipationAssignment | null,
): EvaluationParticipationAssignment[] {
  if (!hero) {
    return [];
  }
  const cycleId = hero.cycleId || hero.cycle?.id;
  const inCycle = assignments.filter(
    (item) => (item.cycleId || item.cycle?.id) === cycleId,
  );
  if (inCycle.length > 1) {
    return inCycle;
  }
  const actionable = assignments.filter(isEvaluateeAssignmentActionable);
  if (actionable.length > 1) {
    return actionable;
  }
  return inCycle.length > 0 ? inCycle : [hero];
}

export function formatAssignmentCloseReasonDetail(
  closeReason: string | null | undefined,
  closeReasonDetail: string | null | undefined,
) {
  if (closeReasonDetail?.trim()) {
    return closeReasonDetail.trim();
  }
  if (closeReason === "INITIAL_GOAL_AGREEMENT_EXPIRED") {
    return "به‌دلیل پایان مهلت مرحله آغاز دوره، توافق اهداف یا خودارزیابی الزامی تکمیل نشد";
  }
  return null;
}

export function evaluationAssignmentStatusLabel(status: string | undefined) {
  if (!status) {
    return "—";
  }
  return assignmentStatusLabels[status] ?? status;
}

export function evaluationPhaseDisplayStatusLabel(
  status: EvaluationPhaseDisplayStatus,
) {
  return phaseDisplayLabels[status];
}

export function formatPersianDateTime(value: string | null | undefined) {
  if (!value) {
    return "—";
  }
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatPersianDate(value: string | null | undefined) {
  if (!value) {
    return "—";
  }
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

export function formatRemainingDuration(ms: number | null | undefined) {
  if (ms == null) {
    return null;
  }
  if (ms <= 0) {
    return "مهلت به پایان رسیده است";
  }
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) {
    parts.push(`${toFarsiNumber(String(days))} روز`);
  }
  if (hours > 0) {
    parts.push(`${toFarsiNumber(String(hours))} ساعت`);
  }
  if (minutes > 0 && days < 2) {
    parts.push(`${toFarsiNumber(String(minutes))} دقیقه`);
  }
  return parts.length ? `${parts.join(" و ")} باقی مانده` : "کمتر از یک دقیقه";
}

export function currentPhaseWindow(assignment: EvaluationParticipationAssignment) {
  const phase = assignment.phases?.find((p) => p.phase === assignment.currentPhase);
  return phase ?? null;
}

export function cyclePhaseScheduleLines(cycle: EvaluationCycle | null) {
  if (!cycle) {
    return [];
  }
  return [
    { label: "پایان مرحله آغاز دوره", at: cycle.initialEndsAt },
    { label: "پایان مرحله حین دوره", at: cycle.duringEndsAt },
    { label: "پایان مرحله نهایی", at: cycle.finalEndsAt },
  ];
}

export function phaseStatusBadgeClass(status: EvaluationPhaseDisplayStatus) {
  switch (status) {
    case "COMPLETED":
      return " text-success";
    case "OPEN":
      return "bg-primary/15 text-primary";
    case "EXPIRED":
      return " text-danger";
    default:
      return "bg-background text-text-secondary border border-border";
  }
}

export function assignmentStatusBadgeClass(status: string | undefined) {
  switch (status) {
    case "ACTIVE":
      return " text-primary";
    case "COMPLETED":
      return " text-success";
    case "CLOSED":
      return " text-danger";
    case "PENDING":
      return " text-warning";
    default:
      return " text-text-secondary border border-border";
  }
}

const PHASE_ORDER = ["INITIAL", "DURING", "FINAL"] as const;

export function resolveTimelineVisualStatus(
  phase: EvaluationPhaseTimelineItem,
  currentPhase: EvaluationParticipationAssignment["currentPhase"],
): EvaluationPhaseDisplayStatus {
  if (phase.status === "EXPIRED") {
    return "EXPIRED";
  }
  const phaseIdx = PHASE_ORDER.indexOf(phase.phase);
  const currentIdx = currentPhase ? PHASE_ORDER.indexOf(currentPhase) : -1;
  if (currentIdx > phaseIdx) {
    return "COMPLETED";
  }
  if (phase.storeStatus === "CLOSED" && phase.status === "COMPLETED") {
    return "COMPLETED";
  }
  return phase.status;
}

export function timelineFromAssignment(
  assignment: EvaluationParticipationAssignment,
): EvaluationPhaseTimelineItem[] {
  if (assignment.phaseTimeline?.length) {
    return assignment.phaseTimeline;
  }
  return (assignment.phases ?? []).map((phase) => ({
    id: phase.id,
    phase: phase.phase,
    status:
      phase.status === "UPCOMING"
        ? "PENDING"
        : phase.status === "OPEN"
          ? "OPEN"
          : "COMPLETED",
    opensAt: phase.opensAt,
    closesAt: phase.closesAt,
    closedAt: phase.closedAt,
    remainingMs: null,
    expiredReason: null,
  }));
}