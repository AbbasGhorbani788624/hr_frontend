import type { DevelopmentPlan } from "../../../evaluation/developmentPlanApi";
import {
  addCalendarDaysIso,
  HORIZON_DAY_BOUNDS,
} from "../../../evaluation/developmentPlanHorizon";
import { formatPersianDate } from "../../../evaluation/evaluationParticipationDisplay";
import {
  type DateDraftMap,
  findActionById,
  orderedDevelopmentActions,
  type PrerequisiteDraftMap,
  resolveActionDates,
  resolvePrerequisiteId,
} from "./developmentPlanActionUtils";

export type DevelopmentPlanActionIssue = {
  actionId: string;
  code: string;
  messageFa: string;
};

const isoDay = (iso: string) => iso.slice(0, 10);

export const validateDevelopmentPlanScheduling = (
  plan: DevelopmentPlan,
  dateDraft: DateDraftMap,
  prerequisiteDraft: PrerequisiteDraftMap = {},
): DevelopmentPlanActionIssue[] => {
  const issues: DevelopmentPlanActionIssue[] = [];
  const actions = orderedDevelopmentActions(plan.actions);
  if (actions.length === 0) {
    return issues;
  }

  const allStarts: string[] = [];

  for (const action of actions) {
    const { startDate, endDate } = resolveActionDates(action, dateDraft);
    const step = actions.findIndex((row) => row.id === action.id) + 1;

    if (!startDate || !endDate) {
      issues.push({
        actionId: action.id,
        code: "MISSING_DATES",
        messageFa: `مرحله ${step}: تاریخ شروع یا پایان تنظیم نشده است.`,
      });
      continue;
    }

    if (isoDay(endDate) < isoDay(startDate)) {
      issues.push({
        actionId: action.id,
        code: "END_BEFORE_START",
        messageFa: `مرحله ${step}: تاریخ پایان نمی‌تواند قبل از شروع باشد.`,
      });
    }

    allStarts.push(startDate);

    const prereq = findActionById(
      plan.actions,
      resolvePrerequisiteId(action, prerequisiteDraft),
    );
    if (prereq) {
      const prereqStep =
        actions.findIndex((row) => row.id === prereq.id) + 1;
      const prereqDates = resolveActionDates(prereq, dateDraft);
      if (
        prereqDates.endDate &&
        startDate &&
        isoDay(startDate) < isoDay(prereqDates.endDate)
      ) {
        issues.push({
          actionId: action.id,
          code: "START_BEFORE_PREREQUISITE",
          messageFa: `مرحله ${step}: تاریخ شروع (${formatPersianDate(startDate)}) زودتر از پایان مرحله ${prereqStep} (${formatPersianDate(prereqDates.endDate)}) است.`,
        });
      }
    }
  }

  if (plan.horizon && allStarts.length > 0) {
    const bounds = HORIZON_DAY_BOUNDS[plan.horizon];
    const anchor = allStarts.reduce((a, b) => (a < b ? a : b));
    const maxAllowedEnd = addCalendarDaysIso(anchor, bounds.maxDays);
    for (const action of actions) {
      const { endDate } = resolveActionDates(action, dateDraft);
      const step = actions.findIndex((row) => row.id === action.id) + 1;
      if (endDate && isoDay(endDate) > isoDay(maxAllowedEnd)) {
        issues.push({
          actionId: action.id,
          code: "OUTSIDE_HORIZON",
          messageFa: `مرحله ${step}: پایان (${formatPersianDate(endDate)}) از افق «${plan.horizonLabelFa ?? "برنامه"}» (حداکثر تا ${formatPersianDate(maxAllowedEnd)}) فراتر است.`,
        });
      }
    }
  }

  return issues;
};

export const issuesByActionId = (issues: DevelopmentPlanActionIssue[]) => {
  const map = new Map<string, DevelopmentPlanActionIssue[]>();
  for (const issue of issues) {
    const list = map.get(issue.actionId) ?? [];
    list.push(issue);
    map.set(issue.actionId, list);
  }
  return map;
};

/** فقط خطاهای ورودی دستی کاربر — پیش‌نیاز/افق هنگام بارگذاری و تأیید خودکار تنظیم می‌شوند. */
export const SCHEDULING_ISSUES_FOR_UI = new Set([
  "MISSING_DATES",
  "END_BEFORE_START",
]);

export const filterSchedulingIssuesForDisplay = (
  issues: DevelopmentPlanActionIssue[],
) => issues.filter((issue) => SCHEDULING_ISSUES_FOR_UI.has(issue.code));