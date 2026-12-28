import { useQuery } from "@tanstack/react-query";
import type { StructureStepId } from "../components/structure/structureStepSearchParams";
import type { StructureStepCompletion } from "./useStructureStepCompletion";
import { fetchDraftContent } from "../lib/orgStructureVersionDraftApi";
import type { OrgStructureVersionContent } from "../lib/orgStructureVersionTypes";

const toDay = (value: string) => value.slice(0, 10);

const snapshotHasCompletePrimaryPlacement = (content: OrgStructureVersionContent) => {
  const asOf = toDay(content.captureAsOfDate);
  const withPosition = new Set<string>();
  const withJob = new Set<string>();

  for (const row of content.employeePositionAssignments ?? []) {
    if (!row.isPrimary || row.status !== "ACTIVE") continue;
    if (toDay(row.startDate) > asOf) continue;
    if (row.endDate && toDay(row.endDate) <= asOf) continue;
    withPosition.add(row.employeeId);
  }
  for (const row of content.employeeJobAssignments ?? []) {
    if (!row.isPrimary || row.status !== "ACTIVE") continue;
    if (toDay(row.startDate) > asOf) continue;
    if (row.endDate && toDay(row.endDate) <= asOf) continue;
    withJob.add(row.employeeId);
  }

  if (withPosition.size === 0) {
    return false;
  }
  for (const employeeId of withPosition) {
    if (!withJob.has(employeeId)) {
      return false;
    }
  }
  return true;
};

export function computeDraftStructureStepCompletion(
  content: OrgStructureVersionContent,
): StructureStepCompletion {
  const hasUnits = content.departments.length > 0;
  const hasPositions = content.positions.length > 0;
  const hasJobs = content.jobs.length > 0;
  const assignmentsOk = snapshotHasCompletePrimaryPlacement(content);

  return {
    overview: hasUnits && hasPositions && hasJobs,
    units: hasUnits,
    positions: hasPositions,
    jobs: hasJobs,
    assignments: assignmentsOk,
    versions: false,
  };
}

export function useDraftStructureStepCompletion(companyId: string, versionId: string) {
  return useQuery({
    queryKey: ["company", companyId, "draft-structure-step-completion", versionId],
    enabled: Boolean(companyId && versionId),
    staleTime: 10_000,
    queryFn: async () => {
      const content = await fetchDraftContent(companyId, versionId);
      return computeDraftStructureStepCompletion(content);
    },
  });
}