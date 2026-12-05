import { ProfileOrgExpectationsPanel } from "./ProfileOrgExpectationsPanel";
import type { ProfilePerspective } from "./profileInsightsTypes";

type ProfileTab = "basic" | "performance" | "competencies";

export function ProfilePerspectiveOrgExtras({
  perspective,
  activeTab,
  mode = { type: "self" },
}: {
  perspective: ProfilePerspective;
  activeTab: ProfileTab;
  mode?:
    | { type: "self" }
    | { type: "employee"; companyId: string; employeeId: string };
}) {
  if (activeTab === "basic") {
    return null;
  }

  const kind = activeTab === "performance" ? "performance" : "competencies";

  return (
    <ProfileOrgExpectationsPanel
      mode={mode}
      perspective={perspective}
      kind={kind}
    />
  );
}