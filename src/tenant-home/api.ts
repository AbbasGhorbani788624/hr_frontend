import { api } from "../lib/api";
import type {
  StoppedEvaluationAssignmentsPage,
  TenantHomeOverview,
} from "./types";

export async function getTenantHomeOverview(companyId: string) {
  const { data } = await api.get<{ success: true; data: TenantHomeOverview }>(
    `/companies/${encodeURIComponent(companyId)}/home/overview`,
  );
  return data.data;
}

export async function getStoppedEvaluationAssignments(
  companyId: string,
  params?: { cycleId?: string; page?: number; pageSize?: number },
) {
  const { data } = await api.get<{
    success: true;
    data: StoppedEvaluationAssignmentsPage;
  }>(`/companies/${encodeURIComponent(companyId)}/evaluation/stopped-assignments`, {
    params,
  });
  return data.data;
}