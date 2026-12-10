import { useQuery } from "@tanstack/react-query";
import { ProfileAssignmentContextBanner } from "./ProfileAssignmentContextBanner";
import { selfProfileResolutionQueryOptions } from "./profileInsightsQuery";

export function ProfileSelfResolutionBanner() {
  const query = useQuery(selfProfileResolutionQueryOptions());

  if (query.isLoading || query.isError || !query.data) {
    return null;
  }

  return (
    <ProfileAssignmentContextBanner
      context={query.data.context}
      showAnchorLink
    />
  );
}