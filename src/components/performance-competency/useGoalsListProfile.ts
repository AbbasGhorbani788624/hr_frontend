import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { entityProfilesQueryKey, listProfilesParams } from "./entityProfileApi";
import type { EntityProfileSummary, OrgScope } from "./types";

export function useGoalsListProfile(
  companyId: string,
  scope: OrgScope,
  entityId: string,
  contentSource: "MANAGER" | "AI" = "MANAGER",
) {
  const entityKey = scope === "COMPANY" ? companyId : entityId;
  const enabled =
    Boolean(companyId) && (scope === "COMPANY" || Boolean(entityId));

  const profilesQuery = useQuery({
    queryKey: entityProfilesQueryKey(companyId, scope, entityKey, contentSource),
    enabled,
    queryFn: async () =>
      (
        await api.get<{ success: true; data: EntityProfileSummary[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
          { params: listProfilesParams(scope, entityKey, contentSource) },
        )
      ).data.data,
  });

  const activeProfile = profilesQuery.data?.find((p) => p.status === "ACTIVE");
  const listProfile = activeProfile ?? profilesQuery.data?.[0];

  return {
    profilesQuery,
    activeProfile,
    listProfile,
    hasActiveProfile: Boolean(activeProfile),
  };
}