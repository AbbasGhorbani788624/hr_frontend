import type {
  DevelopmentPlan,
  DevelopmentPlanAction,
} from "../../../evaluation/developmentPlanApi";
import {
  actionStatusLabel,
  actionTimelineStatus,
} from "../../../evaluation/developmentPlanDisplay";

export type DateDraftMap = Record<
  string,
  { startDate: string; endDate: string }
>;

/** undefined = بدون تغییر؛ null = حذف پیش‌نیاز */
export type PrerequisiteDraftMap = Record<string, string | null | undefined>;

export const resolvePrerequisiteId = (
  action: DevelopmentPlanAction,
  prerequisiteDraft: PrerequisiteDraftMap,
) => {
  if (Object.prototype.hasOwnProperty.call(prerequisiteDraft, action.id)) {
    return prerequisiteDraft[action.id] ?? null;
  }
  return action.prerequisiteActionId;
};

export const buildPrerequisiteDraftFromPlan = (
  _plan: DevelopmentPlan,
): PrerequisiteDraftMap => ({});

export const orderedDevelopmentActions = (
  actions: DevelopmentPlanAction[],
): DevelopmentPlanAction[] =>
  [...actions].sort((a, b) => a.sortOrder - b.sortOrder);

export const actionStepNumber = (
  action: DevelopmentPlanAction,
  actions: DevelopmentPlanAction[],
) => orderedDevelopmentActions(actions).findIndex((row) => row.id === action.id) + 1;

export const findActionById = (
  actions: DevelopmentPlanAction[],
  actionId: string | null | undefined,
) => (actionId ? actions.find((row) => row.id === actionId) ?? null : null);

export const prerequisiteStepRef = (
  action: DevelopmentPlanAction,
  actions: DevelopmentPlanAction[],
  prerequisiteDraft: PrerequisiteDraftMap = {},
) => {
  const prereq = findActionById(
    actions,
    resolvePrerequisiteId(action, prerequisiteDraft),
  );
  if (!prereq) {
    return null;
  }
  const step = actionStepNumber(prereq, actions);
  return { step, title: prereq.title, id: prereq.id };
};

export const wouldCreatePrerequisiteCycle = (
  actions: DevelopmentPlanAction[],
  actionId: string,
  candidatePrerequisiteId: string | null,
) => {
  if (!candidatePrerequisiteId || candidatePrerequisiteId === actionId) {
    return candidatePrerequisiteId === actionId;
  }
  const byId = new Map(actions.map((row) => [row.id, row]));
  let cursor: string | null = candidatePrerequisiteId;
  while (cursor) {
    if (cursor === actionId) {
      return true;
    }
    cursor = byId.get(cursor)?.prerequisiteActionId ?? null;
  }
  for (const row of actions) {
    if (row.prerequisiteActionId !== actionId) {
      continue;
    }
    if (row.id === candidatePrerequisiteId) {
      return true;
    }
  }
  return false;
};

export const countUnsavedPrerequisiteChanges = (
  plan: DevelopmentPlan,
  prerequisiteDraft: PrerequisiteDraftMap,
) => {
  let count = 0;
  for (const action of plan.actions) {
    if (!Object.prototype.hasOwnProperty.call(prerequisiteDraft, action.id)) {
      continue;
    }
    const next = prerequisiteDraft[action.id] ?? null;
    const current = action.prerequisiteActionId;
    if (next !== current) {
      count += 1;
    }
  }
  return count;
};

export const resolveActionDates = (
  action: DevelopmentPlanAction,
  dateDraft: DateDraftMap,
) => {
  const draft = dateDraft[action.id];
  return {
    startDate: draft?.startDate ?? action.startDate,
    endDate: draft?.endDate ?? action.endDate,
  };
};

export const buildDateDraftFromPlan = (plan: DevelopmentPlan): DateDraftMap => {
  const draft: DateDraftMap = {};
  for (const action of plan.actions) {
    draft[action.id] = {
      startDate: action.startDate,
      endDate: action.endDate,
    };
  }
  return draft;
};

export const buildActionPatchPayload = (
  plan: DevelopmentPlan,
  dateDraft: DateDraftMap,
  prerequisiteDraft: PrerequisiteDraftMap,
) =>
  plan.actions.map((action) => {
    const dates = resolveActionDates(action, dateDraft);
    return {
      actionId: action.id,
      startDate: dates.startDate,
      endDate: dates.endDate,
      prerequisiteActionId: resolvePrerequisiteId(action, prerequisiteDraft),
    };
  });

export const countUnsavedDateChanges = (
  plan: DevelopmentPlan,
  dateDraft: DateDraftMap,
) => {
  let count = 0;
  for (const action of plan.actions) {
    const dates = resolveActionDates(action, dateDraft);
    if (
      dates.startDate !== action.startDate ||
      dates.endDate !== action.endDate
    ) {
      count += 1;
    }
  }
  return count;
};

export const computeActionSummaryStats = (actions: DevelopmentPlanAction[]) => {
  let completed = 0;
  let inProgress = 0;
  let notStarted = 0;
  let progressSum = 0;
  for (const action of actions) {
    progressSum += action.progressPercent;
    const label = actionStatusLabel(action);
    if (label === "تکمیل شده") {
      completed += 1;
    } else if (label === "در حال انجام") {
      inProgress += 1;
    } else {
      notStarted += 1;
    }
  }
  const total = actions.length;
  const averageProgress =
    total > 0 ? Math.round(progressSum / total) : 0;
  return { total, completed, inProgress, notStarted, averageProgress };
};

export type TimelineWindow = {
  min: string;
  max: string;
  startMs: number;
  endMs: number;
  spanMs: number;
};

export const computeTimelineWindow = (
  actions: DevelopmentPlanAction[],
  dateDraft: DateDraftMap,
): TimelineWindow | null => {
  if (actions.length === 0) {
    return null;
  }
  const dates = actions.map((action) => resolveActionDates(action, dateDraft));
  const min = dates.reduce(
    (acc, row) => (row.startDate < acc ? row.startDate : acc),
    dates[0].startDate,
  );
  const max = dates.reduce(
    (acc, row) => (row.endDate > acc ? row.endDate : acc),
    dates[0].endDate,
  );
  const startMs = new Date(`${min}T12:00:00.000Z`).getTime();
  const endMs = new Date(`${max}T12:00:00.000Z`).getTime();
  const spanMs = Math.max(endMs - startMs, 24 * 60 * 60 * 1000);
  return { min, max, startMs, endMs, spanMs };
};

export const barPositionPercent = (
  action: DevelopmentPlanAction,
  dateDraft: DateDraftMap,
  window: TimelineWindow,
) => {
  const { startDate, endDate } = resolveActionDates(action, dateDraft);
  const start = new Date(`${startDate}T12:00:00.000Z`).getTime();
  const end = new Date(`${endDate}T12:00:00.000Z`).getTime();
  const left = ((start - window.startMs) / window.spanMs) * 100;
  const width = ((end - start) / window.spanMs) * 100;
  return {
    left: Math.max(0, Math.min(100, left)),
    width: Math.max(2, Math.min(100 - left, width)),
  };
};

export const actionWithResolvedDates = (
  action: DevelopmentPlanAction,
  dateDraft: DateDraftMap,
): DevelopmentPlanAction => {
  const dates = resolveActionDates(action, dateDraft);
  return { ...action, ...dates };
};

export const timelineStatusForDraft = (
  action: DevelopmentPlanAction,
  dateDraft: DateDraftMap,
) => actionTimelineStatus(actionWithResolvedDates(action, dateDraft));