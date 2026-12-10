import { queryOptions } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type {
  ProfileOrgSummaryData,
  ProfileResolutionData,
} from "./profileInsightsTypes";
import type { UnifiedCompetencyAssessmentData } from "./unifiedCompetencyTypes";
import type { OrgPlacementData } from "./orgPlacementTypes";
import type { AssignedProfileContentData } from "./profileInsightsTypes";

export const selfProfileResolutionQueryKey = ["profile", "resolution"] as const;

export const selfUnifiedCompetencyQueryKey = [
  "profile",
  "competency-unified",
] as const;

export const selfOrgPlacementQueryKey = ["profile", "org-placement"] as const;

export const selfOrgSummaryQueryKey = ["profile", "org-summary"] as const;
export const selfAssignedProfileContentQueryKey = [
  "profile",
  "assigned-content",
] as const;

export function selfAssignedProfileContentQueryOptions(enabled = true) {
  return queryOptions({
    queryKey: selfAssignedProfileContentQueryKey,
    enabled,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: AssignedProfileContentData;
        }>("/me/profile/assigned-content")
      ).data.data,
    staleTime: 60_000,
  });
}

export function employeeProfileResolutionQueryKey(
  companyId: string,
  employeeId: string,
) {
  return [
    "company",
    companyId,
    "employee",
    employeeId,
    "profile-resolution",
  ] as const;
}

export function employeeOrgPlacementQueryKey(
  companyId: string,
  employeeId: string,
) {
  return [
    "company",
    companyId,
    "employee",
    employeeId,
    "org-placement",
  ] as const;
}

export function employeeUnifiedCompetencyQueryKey(
  companyId: string,
  employeeId: string,
) {
  return [
    "company",
    companyId,
    "employee",
    employeeId,
    "competency-unified",
  ] as const;
}

export function employeeOrgSummaryQueryKey(
  companyId: string,
  employeeId: string,
) {
  return [
    "company",
    companyId,
    "employee",
    employeeId,
    "org-summary",
  ] as const;
}

export function selfProfileResolutionQueryOptions(enabled = true) {
  return queryOptions({
    queryKey: selfProfileResolutionQueryKey,
    enabled,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: ProfileResolutionData;
        }>("/me/profile/resolution")
      ).data.data,
    staleTime: 60_000,
  });
}

export function selfOrgPlacementQueryOptions(enabled = true) {
  return queryOptions({
    queryKey: selfOrgPlacementQueryKey,
    enabled,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: OrgPlacementData;
        }>("/me/profile/org-placement")
      ).data.data,
    staleTime: 60_000,
  });
}

export function employeeOrgPlacementQueryOptions(
  companyId: string,
  employeeId: string,
) {
  return queryOptions({
    queryKey: employeeOrgPlacementQueryKey(companyId, employeeId),
    enabled: Boolean(companyId && employeeId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: OrgPlacementData;
        }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/org-placement`,
        )
      ).data.data,
    staleTime: 60_000,
  });
}

export function selfUnifiedCompetencyQueryOptions(enabled = true) {
  return queryOptions({
    queryKey: selfUnifiedCompetencyQueryKey,
    enabled,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: UnifiedCompetencyAssessmentData;
        }>("/me/profile/competency-unified")
      ).data.data,
    staleTime: 60_000,
  });
}

export function employeeUnifiedCompetencyQueryOptions(
  companyId: string,
  employeeId: string,
) {
  return queryOptions({
    queryKey: employeeUnifiedCompetencyQueryKey(companyId, employeeId),
    enabled: Boolean(companyId && employeeId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: UnifiedCompetencyAssessmentData;
        }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/competency-unified`,
        )
      ).data.data,
    staleTime: 60_000,
  });
}

export function selfOrgSummaryQueryOptions(enabled = true) {
  return queryOptions({
    queryKey: selfOrgSummaryQueryKey,
    enabled,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: ProfileOrgSummaryData;
        }>("/me/profile/org-summary")
      ).data.data,
    staleTime: 60_000,
  });
}

export function employeeProfileResolutionQueryOptions(
  companyId: string,
  employeeId: string,
) {
  return queryOptions({
    queryKey: employeeProfileResolutionQueryKey(companyId, employeeId),
    enabled: Boolean(companyId && employeeId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: ProfileResolutionData;
        }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/profile-resolution`,
        )
      ).data.data,
    staleTime: 60_000,
  });
}