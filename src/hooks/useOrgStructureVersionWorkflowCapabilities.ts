import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { api } from "../lib/api";
import type { OrgStructureVersionWorkflowCapabilities } from "../lib/orgStructureVersionTypes";

export function orgStructureVersionCapabilitiesQueryKey(companyId: string) {
  return ["company", companyId, "org-structure-version-capabilities"] as const;
}

export function useOrgStructureVersionWorkflowCapabilities(companyId: string) {
  return useQuery({
    queryKey: orgStructureVersionCapabilitiesQueryKey(companyId),
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: OrgStructureVersionWorkflowCapabilities;
        }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/workflow-capabilities`,
        )
      ).data.data,
    retry: (failureCount, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        return false;
      }
      return failureCount < 2;
    },
  });
}