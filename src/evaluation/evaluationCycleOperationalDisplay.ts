import type {
  EvaluationCycle,
  EvaluationCycleAssignmentOverview,
  EvaluationCycleOperationalSummary,
  EvaluationCycleStatus,
} from "./api";

export type EvaluationCycleOperationalKind =
  | "ANOMALY_ALL_TERMINAL_BUT_ACTIVE"
  | "AWAITING_ANALYSIS_PUBLISH"
  | "EVALUATION_DEADLINE_ENDED"
  | "IN_PROGRESS"
  | "COMPLETING_ASSIGNMENTS"
  | "NEUTRAL_IN_PROGRESS";

export type EvaluationCycleOperationalDisplay = {
  kind: EvaluationCycleOperationalKind;
  /** وضعیت عملیاتی — زیر برچسب اصلی دوره */
  label: string;
  /** راهنمای کوتاه برای مدیر */
  hint?: string;
  finalPhaseDeadlineEnded: boolean | null;
  completedAssignments: number | null;
  totalAssignments: number | null;
};

const labels: Record<EvaluationCycleOperationalKind, string> = {
  ANOMALY_ALL_TERMINAL_BUT_ACTIVE: "نیازمند بررسی سیستم",
  AWAITING_ANALYSIS_PUBLISH: "در انتظار تحلیل و انتشار نتایج",
  EVALUATION_DEADLINE_ENDED: "مهلت ارزیابی پایان یافته",
  IN_PROGRESS: "در حال برگزاری",
  COMPLETING_ASSIGNMENTS: "در حال تکمیل تخصیص‌ها",
  NEUTRAL_IN_PROGRESS: "در جریان",
};

export function parseScheduleInstant(
  value: string | null | undefined,
): number | null {
  if (!value?.trim()) {
    return null;
  }
  const ms = new Date(value).getTime();
  return Number.isNaN(ms) ? null : ms;
}

/** هر سه مهلت فاز باید معتبر باشند؛ وگرنه null (حدس نزن). */
export function allCyclePhaseDeadlinesPassed(
  cycle: Pick<
    EvaluationCycle,
    "initialEndsAt" | "duringEndsAt" | "finalEndsAt"
  >,
  nowMs: number,
): boolean | null {
  const initial = parseScheduleInstant(cycle.initialEndsAt);
  const during = parseScheduleInstant(cycle.duringEndsAt);
  const finalEnd = parseScheduleInstant(cycle.finalEndsAt);
  if (initial == null || during == null || finalEnd == null) {
    return null;
  }
  return initial <= nowMs && during <= nowMs && finalEnd <= nowMs;
}

export function finalPhaseDeadlineEnded(
  cycle: Pick<EvaluationCycle, "finalEndsAt">,
  nowMs: number,
): boolean | null {
  const finalEnd = parseScheduleInstant(cycle.finalEndsAt);
  if (finalEnd == null) {
    return null;
  }
  return finalEnd <= nowMs;
}

export function totalsFromOperationalSummary(
  operational: EvaluationCycleOperationalSummary,
): EvaluationCycleAssignmentOverview["totals"] {
  return {
    active: operational.openAssignmentCount,
    completed: 0,
    closed: 0,
    incomplete: 0,
    assignmentCount:
      operational.openAssignmentCount + operational.terminalAssignmentCount,
  };
}

type ResolveInput = {
  cycleStatus: EvaluationCycleStatus;
  initialEndsAt?: string | null;
  duringEndsAt?: string | null;
  finalEndsAt?: string | null;
  operational?: EvaluationCycleOperationalSummary | null;
  totals?: EvaluationCycleAssignmentOverview["totals"];
  nowMs?: number;
};

/** Single entry for list + detail: pass cycle and optional overview override. */
export function resolveEvaluationCycleOperationalDisplayForCycle(
  cycle: Pick<
    EvaluationCycle,
    | "status"
    | "initialEndsAt"
    | "duringEndsAt"
    | "finalEndsAt"
    | "operationalSummary"
  >,
  options?: {
    operational?: EvaluationCycleOperationalSummary | null;
    totals?: EvaluationCycleAssignmentOverview["totals"];
    nowMs?: number;
  },
): EvaluationCycleOperationalDisplay | null {
  const operational =
    options?.operational ?? cycle.operationalSummary ?? undefined;
  return resolveEvaluationCycleOperationalDisplay({
    cycleStatus: cycle.status,
    initialEndsAt: cycle.initialEndsAt,
    duringEndsAt: cycle.duringEndsAt,
    finalEndsAt: cycle.finalEndsAt,
    operational: operational ?? undefined,
    totals:
      options?.totals ??
      (operational ? totalsFromOperationalSummary(operational) : undefined),
    nowMs: options?.nowMs,
  });
}

export function resolveEvaluationCycleOperationalDisplay(
  input: ResolveInput,
): EvaluationCycleOperationalDisplay | null {
  if (input.cycleStatus !== "ACTIVE") {
    return null;
  }

  const nowMs = input.nowMs ?? Date.now();
  const cycleDates: Pick<
    EvaluationCycle,
    "initialEndsAt" | "duringEndsAt" | "finalEndsAt"
  > = {
    initialEndsAt: input.initialEndsAt ?? null,
    duringEndsAt: input.duringEndsAt ?? null,
    finalEndsAt: input.finalEndsAt ?? null,
  };
  const deadlinesPassedFromDates = allCyclePhaseDeadlinesPassed(
    cycleDates,
    nowMs,
  );
  const deadlinesPassed =
    input.operational?.allPhaseDeadlinesPassed ??
    deadlinesPassedFromDates ??
    false;
  const finalEnded =
    finalPhaseDeadlineEnded(cycleDates, nowMs) ??
    (input.finalEndsAt ? deadlinesPassed : null);

  const openCount =
    input.operational?.openAssignmentCount ?? input.totals?.active ?? null;
  const totalCount = input.totals?.assignmentCount ?? null;
  const completedCount =
    input.totals != null
      ? input.totals.completed + input.totals.closed
      : input.operational?.terminalAssignmentCount ?? null;

  const completedAssignments = completedCount;
  const totalAssignments = totalCount;

  const awaitingPublish = input.operational?.awaitingPublishCount ?? 0;
  const allTerminal =
    input.operational?.allAssignmentsTerminal === true ||
    (openCount === 0 && totalCount != null && totalCount > 0);

  let kind: EvaluationCycleOperationalKind;

  if (allTerminal) {
    kind = "ANOMALY_ALL_TERMINAL_BUT_ACTIVE";
  } else if (awaitingPublish > 0) {
    kind = "AWAITING_ANALYSIS_PUBLISH";
  } else if (deadlinesPassed && openCount != null && openCount > 0) {
    kind = "EVALUATION_DEADLINE_ENDED";
  } else if (deadlinesPassedFromDates === false) {
    kind = "IN_PROGRESS";
  } else if (openCount != null && openCount > 0) {
    kind = "COMPLETING_ASSIGNMENTS";
  } else if (deadlinesPassedFromDates == null && !input.operational) {
    kind = "NEUTRAL_IN_PROGRESS";
  } else {
    kind = "NEUTRAL_IN_PROGRESS";
  }

  const label = labels[kind];
  let hint: string | undefined;
  switch (kind) {
    case "ANOMALY_ALL_TERMINAL_BUT_ACTIVE":
      hint =
        "همهٔ تخصیص‌ها پایان یافته یا بسته شده‌اند، اما وضعیت دوره هنوز «فعال» است. Scheduler یا انتشار نهایی را بررسی کنید.";
      break;
    case "AWAITING_ANALYSIS_PUBLISH":
      hint =
        "دوره از نظر زمانی ممکن است به پایان رسیده باشد؛ هنوز «فعال» است چون فرم نهایی ارسال شده و منتظر تحلیل یا انتشار نتیجه است.";
      break;
    case "EVALUATION_DEADLINE_ENDED":
      hint =
        "مهلت‌های زمانی مراحل گذشته‌اند، اما تخصیص‌های باز هنوز از نظر عملیاتی بسته نشده‌اند.";
      break;
    case "IN_PROGRESS":
      hint = "حداقل یک مهلت مرحله هنوز به پایان نرسیده است.";
      break;
    case "COMPLETING_ASSIGNMENTS":
      hint = "تخصیص‌های باز در مراحل مختلف در حال پیشرفت هستند.";
      break;
    default:
      hint = "وضعیت عملیاتی دقیق‌تر پس از بارگذاری خلاصهٔ تخصیص‌ها مشخص می‌شود.";
      break;
  }

  return {
    kind,
    label,
    hint,
    finalPhaseDeadlineEnded: finalEnded,
    completedAssignments,
    totalAssignments,
  };
}