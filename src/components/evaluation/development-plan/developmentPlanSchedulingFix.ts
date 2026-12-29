import type { DevelopmentPlan } from "../../../evaluation/developmentPlanApi";
import {
  addCalendarDaysIso,
  HORIZON_DAY_BOUNDS,
} from "../../../evaluation/developmentPlanHorizon";
import {
  buildDateDraftFromPlan,
  type DateDraftMap,
  findActionById,
  orderedDevelopmentActions,
  type PrerequisiteDraftMap,
  resolveActionDates,
  resolvePrerequisiteId,
} from "./developmentPlanActionUtils";

const isoDay = (iso: string) => iso.slice(0, 10);

const daySpanInclusive = (startIso: string, endIso: string) => {
  const start = new Date(`${isoDay(startIso)}T12:00:00.000Z`).getTime();
  const end = new Date(`${isoDay(endIso)}T12:00:00.000Z`).getTime();
  return Math.max(1, Math.round((end - start) / 86400000) + 1);
};

/** جابجایی شروع اقدام به پایان پیش‌نیاز وقتی AI تاریخ ناسازگار داده است. */
export const autoAlignDatesWithPrerequisites = (
  plan: DevelopmentPlan,
  dateDraft: DateDraftMap,
  prerequisiteDraft: PrerequisiteDraftMap,
): DateDraftMap => {
  const next: DateDraftMap = { ...dateDraft };
  const actions = orderedDevelopmentActions(plan.actions);

  for (const action of actions) {
    const prereqId = resolvePrerequisiteId(action, prerequisiteDraft);
    const prereq = findActionById(plan.actions, prereqId);
    if (!prereq) {
      continue;
    }
    const prereqDates = resolveActionDates(prereq, next);
    let { startDate, endDate } = resolveActionDates(action, next);
    if (
      !prereqDates.endDate ||
      !startDate ||
      isoDay(startDate) >= isoDay(prereqDates.endDate)
    ) {
      continue;
    }
    const durationDays = daySpanInclusive(startDate, endDate);
    startDate = prereqDates.endDate;
    endDate = addCalendarDaysIso(startDate, durationDays - 1);
    next[action.id] = { startDate, endDate };
  }

  return next;
};

/** کوتاه‌کردن پایان اقداماتی که از افق انتخاب‌شده فراتر رفته‌اند. */
export const autoFitDatesToHorizon = (
  plan: DevelopmentPlan,
  dateDraft: DateDraftMap,
): DateDraftMap => {
  if (!plan.horizon) {
    return dateDraft;
  }
  const bounds = HORIZON_DAY_BOUNDS[plan.horizon];
  if (!bounds) {
    return dateDraft;
  }

  const next: DateDraftMap = { ...dateDraft };
  const actions = orderedDevelopmentActions(plan.actions);
  if (actions.length === 0) {
    return next;
  }

  const starts = actions
    .map((action) => resolveActionDates(action, next).startDate)
    .filter(Boolean);
  const anchor = starts.reduce((a, b) => (a < b ? a : b));
  const maxAllowedEnd = addCalendarDaysIso(anchor, bounds.maxDays);

  for (const action of actions) {
    let { startDate, endDate } = resolveActionDates(action, next);
    if (!endDate || isoDay(endDate) <= isoDay(maxAllowedEnd)) {
      continue;
    }
    const durationDays = daySpanInclusive(startDate, endDate);
    endDate = maxAllowedEnd;
    startDate = addCalendarDaysIso(endDate, -(durationDays - 1));
    if (isoDay(startDate) > isoDay(endDate)) {
      startDate = endDate;
    }
    next[action.id] = { startDate, endDate };
  }

  return next;
};

export const autoFixDevelopmentPlanScheduling = (
  plan: DevelopmentPlan,
  dateDraft: DateDraftMap,
  prerequisiteDraft: PrerequisiteDraftMap,
): DateDraftMap => {
  let next = autoAlignDatesWithPrerequisites(plan, dateDraft, prerequisiteDraft);
  next = autoFitDatesToHorizon(plan, next);
  next = autoAlignDatesWithPrerequisites(plan, next, prerequisiteDraft);
  return next;
};

/** پیش‌نویس تاریخ با هم‌ترازی پیش‌نیاز و افق (بدون نیاز به دکمهٔ دستی). */
export const buildAutoAlignedDateDraft = (
  plan: DevelopmentPlan,
  prerequisiteDraft: PrerequisiteDraftMap = {},
): DateDraftMap =>
  autoFixDevelopmentPlanScheduling(
    plan,
    buildDateDraftFromPlan(plan),
    prerequisiteDraft,
  );