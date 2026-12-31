import type {
  EvaluationAssignment,
  EvaluationCycle,
  EvaluationParticipationAssignment,
  EvaluationPhaseDisplayStatus,
  EvaluationPhaseTimelineItem,
} from "./api";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import {
  isParticipationTerminalStatus,
  participationLensFromRole,
  resolveParticipationAction,
  splitActiveParticipationByBucket,
} from "./participationActionPolicy";
import {
  partitionParticipationAssignments,
  participationAssignmentsForWorkTab,
} from "./participationCartablePartition";

const phaseLabels: Record<string, string> = {
  INITIAL: "آغاز دوره",
  DURING: "حین دوره",
  FINAL: "پایان دوره",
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
      return "text-success";
    case "COMPLETED":
      return "text-text-secondary";
    case "DRAFT":
      return "text-warning";
    default:
      return "text-text-secondary";
  }
}

export type CycleParticipationStatusCounts = {
  completedCount: number;
  incompleteCount: number;
  inProgressCount: number;
  overdueCount: number;
};

/** Assignments missing cycleId are grouped here (no cycle detail route). */
export const UNKNOWN_PARTICIPATION_CYCLE_GROUP_ID =
  "__participation_unknown_cycle__";

export function isUnknownParticipationCycleGroup(cycleId: string) {
  return cycleId === UNKNOWN_PARTICIPATION_CYCLE_GROUP_ID;
}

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

export function participationCycleGroupTitle(
  group: EvaluationParticipationCycleGroup,
) {
  if (isUnknownParticipationCycleGroup(group.cycleId)) {
    return "دوره نامشخص";
  }
  if (group.cycle?.name) {
    return group.cycle.name;
  }
  return `دوره ${toFarsiNumber(String(group.cycle?.cycleNumber ?? "—"))}`;
}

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
    const cycleId =
      assignment.cycleId ||
      assignment.cycle?.id ||
      UNKNOWN_PARTICIPATION_CYCLE_GROUP_ID;
    const bucket = byCycleId.get(cycleId) ?? [];
    bucket.push(assignment);
    byCycleId.set(cycleId, bucket);
  }

  const groups: EvaluationParticipationCycleGroup[] = [];
  for (const [cycleId, rawItems] of byCycleId) {
    const assignmentsForCycle = sortParticipationAssignmentsNewestFirst(
      dedupeParticipationAssignments(rawItems),
    );
    const evaluatorAssignments = sortParticipationAssignmentsNewestFirst(
      assignmentsForCycle.filter(
        (item) => item.participationRole === "EVALUATOR",
      ),
    );
    const evaluateeAssignments = sortParticipationAssignmentsNewestFirst(
      assignmentsForCycle.filter(
        (item) => item.participationRole === "EVALUATEE",
      ),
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

  return groups.sort((a, b) => {
    if (
      isUnknownParticipationCycleGroup(a.cycleId) &&
      !isUnknownParticipationCycleGroup(b.cycleId)
    ) {
      return 1;
    }
    if (
      !isUnknownParticipationCycleGroup(a.cycleId) &&
      isUnknownParticipationCycleGroup(b.cycleId)
    ) {
      return -1;
    }
    return compareParticipationCycleGroups(a, b);
  });
}

/** First archive accordion section to expand: active cycle, else newest group. */
export function resolveDefaultOpenParticipationArchiveCycleId(
  groups: EvaluationParticipationCycleGroup[],
): string | null {
  const withItems = groups.filter((group) => group.assignments.length > 0);
  if (withItems.length === 0) {
    return null;
  }
  const active = withItems.find((group) => group.cycle?.status === "ACTIVE");
  return active?.cycleId ?? withItems[0]!.cycleId;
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

function phaseRemainingSortKey(
  assignment: EvaluationParticipationAssignment,
): number | null {
  if (
    assignment.status === "CLOSED" ||
    assignment.status === "COMPLETED" ||
    assignment.status === "CANCELLED"
  ) {
    return null;
  }
  const ms = assignment.currentPhaseRemainingMs;
  if (ms == null || Number.isNaN(ms)) {
    return null;
  }
  return ms;
}

/** کارتابل: جدیدترین `updatedAt` (یا created/closed) بالاتر — هم‌تراز با بک‌اند workbench. */
export function sortParticipationActionRequiredByUrgency(
  assignments: EvaluationParticipationAssignment[],
  _lens: "evaluatee" | "evaluator",
): EvaluationParticipationAssignment[] {
  return sortParticipationAssignmentsNewestFirst(assignments);
}

/** @see sortParticipationActionRequiredByUrgency */
export function sortParticipationWaitingByUrgency(
  assignments: EvaluationParticipationAssignment[],
): EvaluationParticipationAssignment[] {
  return sortParticipationAssignmentsNewestFirst(assignments);
}

export type UrgentParticipationPick = {
  assignment: EvaluationParticipationAssignment;
  lens: "evaluatee" | "evaluator";
};

type UrgentOperationalCandidate = {
  assignment: EvaluationParticipationAssignment;
  lens: "evaluatee" | "evaluator";
  overdue: boolean;
  phaseOverdue: boolean;
  remaining: number | null;
  updated: number;
};

function compareUrgentOperationalCandidates(
  a: UrgentOperationalCandidate,
  b: UrgentOperationalCandidate,
) {
  if (a.overdue !== b.overdue) {
    return a.overdue ? -1 : 1;
  }
  if (a.phaseOverdue !== b.phaseOverdue) {
    return a.phaseOverdue ? -1 : 1;
  }
  if (a.remaining != null && b.remaining != null && a.remaining !== b.remaining) {
    return a.remaining - b.remaining;
  }
  if (a.remaining != null && b.remaining == null) {
    return -1;
  }
  if (a.remaining == null && b.remaining != null) {
    return 1;
  }
  return b.updated - a.updated;
}

function collectOperationalActionRequiredCandidates(
  assignments: EvaluationParticipationAssignment[],
): UrgentOperationalCandidate[] {
  const candidates: UrgentOperationalCandidate[] = [];

  for (const assignment of assignments) {
    if (isParticipationTerminalStatus(assignment.status)) {
      continue;
    }
    const lens = participationLensFromRole(assignment.participationRole);
    if (lens !== "evaluatee" && lens !== "evaluator") {
      continue;
    }
    const state = resolveParticipationAction(assignment, lens);
    if (state.actionBucket !== "ACTION_REQUIRED") {
      continue;
    }
    candidates.push({
      assignment,
      lens,
      overdue: state.overdue,
      phaseOverdue: Boolean(assignment.phaseOverdue),
      remaining: phaseRemainingSortKey(assignment),
      updated: assignmentParticipationSortTimestamp(assignment),
    });
  }

  return candidates;
}

function pickMostUrgentViewResult(
  assignments: EvaluationParticipationAssignment[],
): UrgentParticipationPick | null {
  const candidates: {
    assignment: EvaluationParticipationAssignment;
    lens: "evaluatee";
    updated: number;
  }[] = [];

  for (const assignment of assignments) {
    if (assignment.status !== "COMPLETED") {
      continue;
    }
    if (assignment.participationRole !== "EVALUATEE") {
      continue;
    }
    const lens = "evaluatee" as const;
    const state = resolveParticipationAction(assignment, lens);
    if (
      state.actionBucket !== "ACTION_REQUIRED" ||
      state.nextAction !== "VIEW_RESULT"
    ) {
      continue;
    }
    if (!assignment.resultPublishedAt) {
      continue;
    }
    candidates.push({
      assignment,
      lens,
      updated: assignmentParticipationSortTimestamp(assignment),
    });
  }

  candidates.sort((a, b) => b.updated - a.updated);
  const top = candidates[0];
  return top ? { assignment: top.assignment, lens: top.lens } : null;
}

/** فوری‌ترین تخصیص نیازمند اقدام در هر دو نقش (برای Overview) */
export function pickMostUrgentParticipationAction(
  assignments: EvaluationParticipationAssignment[],
): UrgentParticipationPick | null {
  const operational = collectOperationalActionRequiredCandidates(assignments);
  operational.sort(compareUrgentOperationalCandidates);
  const topOperational = operational[0];
  if (topOperational) {
    return {
      assignment: topOperational.assignment,
      lens: topOperational.lens,
    };
  }
  return pickMostUrgentViewResult(assignments);
}

export function countDistinctParticipationCycles(
  assignments: EvaluationParticipationAssignment[],
): number {
  return groupParticipationAssignmentsByCycle(assignments).length;
}

export type ParticipationRoleCounts = {
  evaluatee: number;
  evaluator: number;
  total: number;
};

export function countParticipationRoles(
  assignments: EvaluationParticipationAssignment[],
  options?: { activeCycleId?: string | null },
): ParticipationRoleCounts {
  const activeCycleId = options?.activeCycleId ?? null;
  let evaluatee = 0;
  let evaluator = 0;
  for (const assignment of assignments) {
    if (activeCycleId) {
      const cycleId = assignment.cycleId || assignment.cycle?.id;
      if (cycleId !== activeCycleId) {
        continue;
      }
    }
    if (assignment.participationRole === "EVALUATEE") {
      evaluatee += 1;
    } else if (assignment.participationRole === "EVALUATOR") {
      evaluator += 1;
    }
  }
  return { evaluatee, evaluator, total: evaluatee + evaluator };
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
    const name = isUnknownParticipationCycleGroup(group.cycleId)
      ? "دوره نامشخص"
      : (group.cycle?.name ?? "");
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
  return paginateParticipationList(items, page, pageSize);
}

export function paginateParticipationList<T>(
  items: T[],
  page: number,
  pageSize: number,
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

export type ParticipationKartableBucketFilter =
  | "ALL"
  | "ACTION_REQUIRED"
  | "WAITING";

export function participationAssignmentKartableSearchText(
  assignment: EvaluationParticipationAssignment,
): string {
  return [
    assignment.cycle?.name,
    assignment.evaluatee?.name,
    assignment.evaluatorEmployee?.name,
    assignment.evaluatorExternal?.displayName,
    assignment.cycle?.cycleNumber != null
      ? String(assignment.cycle.cycleNumber)
      : null,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function filterParticipationAssignmentsForKartable(
  assignments: EvaluationParticipationAssignment[],
  options: {
    searchQuery: string;
    bucketFilter: ParticipationKartableBucketFilter;
    lens: "evaluatee" | "evaluator";
  },
): EvaluationParticipationAssignment[] {
  const query = options.searchQuery.trim().toLowerCase();
  return assignments.filter((assignment) => {
    if (
      query &&
      !participationAssignmentKartableSearchText(assignment).includes(query)
    ) {
      return false;
    }
    if (options.bucketFilter === "ALL") {
      return true;
    }
    const state = resolveParticipationAction(assignment, options.lens);
    return state.actionBucket === options.bucketFilter;
  });
}

export type ParticipationAssignmentSubject = {
  headline: string;
  cycleLine: string;
};

export function participationAssignmentSubject(
  assignment: EvaluationParticipationAssignment,
  counterparty?: "EVALUATEE" | "EVALUATOR",
): ParticipationAssignmentSubject {
  const cycleName = assignment.cycle?.name ?? "دوره مدیریت عملکرد";
  const cycleNum = assignment.cycle?.cycleNumber;
  const cycleLine =
    cycleNum != null
      ? `${cycleName} · دوره ${toFarsiNumber(String(cycleNum))}`
      : cycleName;

  if (!counterparty) {
    return { headline: cycleLine, cycleLine: "" };
  }

  if (counterparty === "EVALUATEE" && assignment.evaluatee?.name) {
    return {
      headline: `ارزیابی ${assignment.evaluatee.name}`,
      cycleLine,
    };
  }

  const evaluatorLabel =
    assignment.evaluatorEmployee?.name ??
    assignment.evaluatorExternal?.displayName;
  if (counterparty === "EVALUATOR" && evaluatorLabel) {
    return {
      headline: `ارزیاب: ${evaluatorLabel}`,
      cycleLine,
    };
  }

  return { headline: cycleLine, cycleLine: "" };
}

export function participationActionBucketFa(
  bucket: ReturnType<typeof resolveParticipationAction>["actionBucket"],
  assignmentStatus?: EvaluationParticipationAssignment["status"],
): string | null {
  if (
    assignmentStatus === "CLOSED" ||
    assignmentStatus === "COMPLETED" ||
    assignmentStatus === "CANCELLED"
  ) {
    return "سابقه";
  }
  switch (bucket) {
    case "ACTION_REQUIRED":
      return "کار با شما";
    case "WAITING":
      return "منتظر دیگران";
    case "COMPLETED":
      return "پایان‌یافته";
    case "CLOSED":
      return "سابقه";
    default:
      return null;
  }
}

export function participationCycleCompanyStatusHint(
  cycleStatus: string | undefined,
): string | null {
  if (!cycleStatus) {
    return null;
  }
  const label = evaluationCycleStatusLabel(cycleStatus);
  if (cycleStatus === "ACTIVE") {
    return `دورهٔ شرکت: ${label} (هنوز به‌صورت اداری بسته نشده)`;
  }
  return `دورهٔ شرکت: ${label}`;
}

export function countParticipationArchiveAssignmentStatuses(
  assignments: EvaluationParticipationAssignment[],
): { completed: number; closed: number; other: number } {
  let completed = 0;
  let closed = 0;
  let other = 0;
  for (const assignment of assignments) {
    if (assignment.status === "COMPLETED") {
      completed += 1;
    } else if (assignment.status === "CLOSED") {
      closed += 1;
    } else {
      other += 1;
    }
  }
  return { completed, closed, other };
}

export type ParticipationLensSummary = {
  active: number;
  completed: number;
  closed: number;
  actionRequired: number;
  waiting: number;
  archives: number;
  totalInRole: number;
};

const lensToParticipationRole = (
  lens: "evaluatee" | "evaluator",
): "EVALUATEE" | "EVALUATOR" =>
  lens === "evaluatee" ? "EVALUATEE" : "EVALUATOR";

export function assignmentsForParticipationLens(
  assignments: EvaluationParticipationAssignment[],
  lens: "evaluatee" | "evaluator",
) {
  const role = lensToParticipationRole(lens);
  return assignments.filter((item) => item.participationRole === role);
}

export function summarizeParticipationForLens(
  assignments: EvaluationParticipationAssignment[],
  lens: "evaluatee" | "evaluator",
): ParticipationLensSummary {
  const role = lensToParticipationRole(lens);
  const { active, archives } = partitionParticipationAssignments(
    assignments,
    role,
  );
  let completed = 0;
  let closed = 0;
  for (const item of archives) {
    if (item.status === "COMPLETED") {
      completed += 1;
    } else if (item.status === "CLOSED") {
      closed += 1;
    }
  }
  const workTabAssignments = participationAssignmentsForWorkTab(
    assignments,
    lens,
  );
  const { actionRequired, waiting } = splitActiveParticipationByBucket(
    workTabAssignments,
    lens,
  );
  return {
    active: workTabAssignments.length,
    completed,
    closed,
    actionRequired: actionRequired.length,
    waiting: waiting.length,
    archives: archives.length,
    totalInRole: active.length + archives.length,
  };
}

export type ParticipationOverviewSituation =
  | "ACTION_REQUIRED"
  | "WAITING_ONLY"
  | "IDLE"
  | "ALL_TERMINAL";

export function resolveParticipationOverviewSituation(
  lensSummary: ParticipationLensSummary,
): ParticipationOverviewSituation {
  if (lensSummary.actionRequired > 0) {
    return "ACTION_REQUIRED";
  }
  if (lensSummary.waiting > 0) {
    return "WAITING_ONLY";
  }
  if (lensSummary.active === 0 && lensSummary.archives > 0) {
    return "ALL_TERMINAL";
  }
  return "IDLE";
}

export function participationOverviewStatusMessage(
  lensSummary: ParticipationLensSummary,
): { situation: ParticipationOverviewSituation; message: string } {
  const situation = resolveParticipationOverviewSituation(lensSummary);
  switch (situation) {
    case "ACTION_REQUIRED":
      return {
        situation,
        message: `شما ${toFarsiNumber(String(lensSummary.actionRequired))} تخصیص دارید که نیازمند اقدام هستند.`,
      };
    case "WAITING_ONLY":
      return {
        situation,
        message:
          lensSummary.waiting === 1
            ? "در حال حاضر کاری برای انجام ندارید. یک تخصیص در انتظار تکمیل فرایند توسط دیگران است."
            : `${toFarsiNumber(String(lensSummary.waiting))} تخصیص در انتظار تکمیل فرایند توسط دیگران است؛ در حال حاضر کاری برای انجام ندارید.`,
      };
    case "ALL_TERMINAL":
      return {
        situation,
        message: "مشارکت شما در تخصیص‌های فعلی تکمیل شده است.",
      };
    case "IDLE":
    default:
      return {
        situation,
        message: "در حال حاضر تخصیص نیازمند پیگیری ندارید.",
      };
  }
}

export function filterParticipationCycleGroupsForLens(
  groups: EvaluationParticipationCycleGroup[],
  lens: "evaluatee" | "evaluator",
): EvaluationParticipationCycleGroup[] {
  return groups.filter((group) =>
    lens === "evaluatee" ? group.evaluateeCount > 0 : group.evaluatorCount > 0,
  );
}

export function participationCycleGroupRolesSummary(
  group: EvaluationParticipationCycleGroup,
): string {
  const parts: string[] = [];
  if (group.evaluateeCount > 0) {
    parts.push("ارزیابی‌شونده");
  }
  if (group.evaluatorCount > 0) {
    parts.push("ارزیاب");
  }
  return parts.length > 0 ? parts.join(" · ") : "—";
}

export function participationParticipationStatusLabel(
  assignment: EvaluationParticipationAssignment,
  lens: "evaluatee" | "evaluator",
  actionState?: ReturnType<typeof resolveParticipationAction>,
): string {
  if (assignment.status === "COMPLETED") {
    return "پایان‌یافته";
  }
  if (assignment.status === "CLOSED" || assignment.status === "CANCELLED") {
    return "بسته‌شده";
  }
  const state =
    actionState ?? resolveParticipationAction(assignment, lens);
  if (state.actionBucket === "ACTION_REQUIRED") {
    return "نیازمند اقدام";
  }
  if (state.actionBucket === "WAITING") {
    return "منتظر دیگران";
  }
  return evaluationAssignmentStatusLabel(assignment.status);
}

export function pickMostUrgentParticipationActionForLens(
  assignments: EvaluationParticipationAssignment[],
  lens: "evaluatee" | "evaluator",
): ReturnType<typeof pickMostUrgentParticipationAction> {
  return pickMostUrgentParticipationAction(
    assignmentsForParticipationLens(assignments, lens),
  );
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

const assignmentCloseReasonLabels: Record<string, string> = {
  INITIAL_GOAL_AGREEMENT_EXPIRED: "پایان مهلت مرحله آغاز بدون توافق و قفل اهداف",
  PHASE_TASKS_INCOMPLETE: "تکمیل‌نشدن کارهای مرحله نهایی (مثلاً ارسال نشدن فرم)",
  ADMIN_CANCELLED: "لغو توسط مدیر شرکت",
  OTHER: "سایر",
};

export function evaluationAssignmentCloseReasonLabel(
  closeReason: string | null | undefined,
) {
  if (!closeReason) {
    return "نامشخص";
  }
  return assignmentCloseReasonLabels[closeReason] ?? closeReason;
}

export function formatStoppedAssignmentCloseReason(
  closeReason: string | null | undefined,
  closeReasonDetail: string | null | undefined,
) {
  const detail = formatAssignmentCloseReasonDetail(closeReason, closeReasonDetail);
  if (detail) {
    return detail;
  }
  return evaluationAssignmentCloseReasonLabel(closeReason);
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

/** متن کمکی کارت CLOSED؛ فقط از دادهٔ بک‌اند یا عبارت خنثی. */
export function participationAssignmentCloseSummary(assignment: {
  closeReason?: string | null;
  closeReasonDetail?: string | null;
}): string {
  const detail = formatAssignmentCloseReasonDetail(
    assignment.closeReason,
    assignment.closeReasonDetail,
  );
  return detail ?? "این تخصیص بسته شده است";
}

export function participationAssignmentRowTrackingHint(
  assignment: {
    status?: string;
    closeReason?: string | null;
    closeReasonDetail?: string | null;
  },
  options?: {
    trackingHint?: string;
    actionHint?: string;
  },
): string | undefined {
  if (assignment.status === "CLOSED" || assignment.status === "CANCELLED") {
    return participationAssignmentCloseSummary(assignment);
  }
  return options?.trackingHint ?? options?.actionHint;
}

export function shouldShowParticipationRowDeadlineMeta(
  assignment: { status?: string },
  displayHint: string | undefined,
  compact: boolean | undefined,
): boolean {
  if (
    assignment.status === "COMPLETED" ||
    assignment.status === "CLOSED" ||
    assignment.status === "CANCELLED"
  ) {
    return false;
  }
  return !compact || !displayHint;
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

export function evaluationPhaseTimelineStatusLabel(
  phase: EvaluationPhaseTimelineItem,
  visualStatus: EvaluationPhaseDisplayStatus,
) {
  if (phase.awaitingSchedule && visualStatus === "PENDING") {
    return "در انتظار پردازش سیستم";
  }
  return evaluationPhaseDisplayStatusLabel(visualStatus);
}

/** Poll assignment detail while phase deadlines passed but scheduler may not have run yet. */
export function assignmentSchedulePollIntervalMs(
  assignment:
    | Pick<EvaluationAssignment, "status" | "phaseTimeline"> & {
        phaseOverdue?: boolean;
      }
    | undefined,
): number | false {
  if (!assignment || assignment.status !== "ACTIVE") {
    return false;
  }
  if (assignment.phaseOverdue) {
    return 60_000;
  }
  if (assignment.phaseTimeline?.some((phase) => phase.awaitingSchedule)) {
    return 60_000;
  }
  return false;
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
      return "text-success";
    case "OPEN":
      return "text-primary";
    case "EXPIRED":
      return "text-danger";
    default:
      return "text-text-secondary";
  }
}

export function assignmentStatusBadgeClass(status: string | undefined) {
  switch (status) {
    case "ACTIVE":
      return "text-primary";
    case "COMPLETED":
      return "text-success";
    case "CLOSED":
      return "text-danger";
    case "PENDING":
      return "text-warning";
    default:
      return "text-text-secondary";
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