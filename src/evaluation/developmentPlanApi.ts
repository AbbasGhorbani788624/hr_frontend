import { api } from "../lib/api";

export type DevelopmentHorizon =
  | "ONE_MONTH"
  | "ONE_TO_THREE_MONTHS"
  | "THREE_TO_SIX_MONTHS"
  | "SIX_TO_TWELVE_MONTHS"
  | "TWELVE_TO_TWENTY_FOUR_MONTHS";

export type DevelopmentPlanStatus =
  | "NOT_REQUESTED"
  | "GENERATING_NARRATIVE"
  | "NARRATIVE_READY"
  | "GENERATING_ACTIONS"
  | "ACTIONS_DRAFT"
  | "LOCKED"
  | "FAILED";

export type DevelopmentPlanAction = {
  id: string;
  planId: string;
  sortOrder: number;
  title: string;
  description: string;
  prerequisiteActionId: string | null;
  startDate: string;
  endDate: string;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
};

export type DevelopmentPlanContent = {
  title?: string;
  summary?: string;
  focusAreas?: {
    title: string;
    rationale: string;
    suggestedActivities: string[];
  }[];
  overallRecommendations?: string[];
};

export type DevelopmentPlan = {
  id: string | null;
  assignmentId: string;
  status: DevelopmentPlanStatus;
  planContent: DevelopmentPlanContent | null;
  narrativeError: string | null;
  actionContextNotes: string | null;
  horizon: DevelopmentHorizon | null;
  horizonLabelFa: string | null;
  actionsError: string | null;
  lockedAt: string | null;
  lockedByUserId: string | null;
  actionsRequestedAt: string | null;
  actionsRequested?: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  actions: DevelopmentPlanAction[];
  assignment?: {
    cycleId?: string;
    cycleTitle?: string | null;
    evaluatorName?: string | null;
  } | null;
  viewerRole?: "evaluatee" | "evaluator" | "admin";
  canWrite?: boolean;
};

export type DevelopmentPlanActionCatalogItem = {
  actionId: string;
  assignmentId: string;
  planId: string;
  planStatus: DevelopmentPlanStatus;
  cycleId: string | null;
  cycleTitle: string;
  evaluatorName: string;
  sortOrder: number;
  title: string;
  startDate: string;
  endDate: string;
  progressPercent: number;
  updatedAt: string;
};

export type DevelopmentPlanActionCatalogPage = {
  items: DevelopmentPlanActionCatalogItem[];
  total: number;
  page: number;
  pageSize: number;
};

export type DevelopmentPlanSummary = {
  planId: string;
  assignmentId: string;
  status: DevelopmentPlanStatus;
  cycleId: string | null;
  cycleTitle: string;
  evaluatorName: string;
  evaluateeName: string;
  planStartDate: string | null;
  planEndDate: string | null;
  actionCount: number;
  averageProgressPercent: number;
  resultPublishedAt: string | null;
};

const companyPath = (companyId: string) =>
  `/companies/${encodeURIComponent(companyId)}`;

const assignmentPath = (companyId: string, assignmentId: string) =>
  `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}`;

export async function listDevelopmentPlanSummaries(companyId: string) {
  const { data } = await api.get<{ data: DevelopmentPlanSummary[] }>(
    `${companyPath(companyId)}/evaluation/development-plans`,
  );
  return data.data;
}

export async function listDevelopmentPlanActionCatalog(
  companyId: string,
  query: {
    q?: string;
    planStatus?: DevelopmentPlanStatus;
    page?: number;
    pageSize?: number;
  },
) {
  const params = new URLSearchParams();
  if (query.q?.trim()) {
    params.set("q", query.q.trim());
  }
  if (query.planStatus) {
    params.set("planStatus", query.planStatus);
  }
  if (query.page) {
    params.set("page", String(query.page));
  }
  if (query.pageSize) {
    params.set("pageSize", String(query.pageSize));
  }
  const qs = params.toString();
  const { data } = await api.get<{ data: DevelopmentPlanActionCatalogPage }>(
    `${companyPath(companyId)}/evaluation/development-plan-actions${qs ? `?${qs}` : ""}`,
  );
  return data.data;
}

export async function getDevelopmentPlan(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<{ data: DevelopmentPlan }>(
    `${assignmentPath(companyId, assignmentId)}/development-plan`,
  );
  return data.data;
}

export async function requestDevelopmentPlan(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.post<{ data: DevelopmentPlan }>(
    `${assignmentPath(companyId, assignmentId)}/development-plan/request`,
  );
  return data.data;
}

export async function requestDevelopmentPlanActions(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.post<{ data: DevelopmentPlan }>(
    `${assignmentPath(companyId, assignmentId)}/development-plan/request-actions`,
  );
  return data.data;
}

export async function generateDevelopmentActions(
  companyId: string,
  assignmentId: string,
  body: { contextNotes: string; horizon: DevelopmentHorizon },
) {
  const { data } = await api.post<{ data: DevelopmentPlan }>(
    `${assignmentPath(companyId, assignmentId)}/development-plan/generate-actions`,
    body,
  );
  return data.data;
}

export async function patchDevelopmentActionDates(
  companyId: string,
  assignmentId: string,
  updates: {
    actionId: string;
    startDate: string;
    endDate: string;
    prerequisiteActionId?: string | null;
  }[],
) {
  const { data } = await api.patch<{ data: DevelopmentPlan }>(
    `${assignmentPath(companyId, assignmentId)}/development-plan/action-dates`,
    { updates },
  );
  return data.data;
}

export async function confirmDevelopmentPlan(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.post<{ data: DevelopmentPlan }>(
    `${assignmentPath(companyId, assignmentId)}/development-plan/confirm`,
  );
  return data.data;
}

export async function patchDevelopmentActionProgress(
  companyId: string,
  assignmentId: string,
  actionId: string,
  progressPercent: number,
) {
  const { data } = await api.patch<{ data: DevelopmentPlan }>(
    `${assignmentPath(companyId, assignmentId)}/development-plan/actions/${encodeURIComponent(actionId)}/progress`,
    { progressPercent },
  );
  return data.data;
}

export const DEVELOPMENT_HORIZON_OPTIONS: {
  value: DevelopmentHorizon;
  label: string;
}[] = [
  { value: "ONE_MONTH", label: "۱ ماه" },
  { value: "ONE_TO_THREE_MONTHS", label: "۱ تا ۳ ماه" },
  { value: "THREE_TO_SIX_MONTHS", label: "۳ تا ۶ ماه" },
  { value: "SIX_TO_TWELVE_MONTHS", label: "۶ تا ۱۲ ماه" },
  { value: "TWELVE_TO_TWENTY_FOUR_MONTHS", label: "۱۲ تا ۲۴ ماه" },
];