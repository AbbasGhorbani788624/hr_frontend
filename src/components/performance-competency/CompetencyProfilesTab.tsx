import { useState } from "react";
import { CompetencyExpectationsTab } from "./CompetencyExpectationsTab";
import type { OrgScope } from "./types";

type CompetencyProfilesTabProps = {
  companyId: string;
  companyName: string;
};

/** @deprecated name — UI is «شایستگی‌های مورد انتظار» */
export function CompetencyProfilesTab({
  companyId,
  companyName,
}: CompetencyProfilesTabProps) {
  const [scope, setScope] = useState<OrgScope>("COMPANY");
  const [entityId, setEntityId] = useState(companyId);
  const [profileId, setProfileId] = useState("");

  return (
    <CompetencyExpectationsTab
      companyId={companyId}
      companyName={companyName}
      scope={scope}
      entityId={entityId}
      profileId={profileId}
      onScopeChange={(next) => {
        setScope(next);
        setEntityId(next === "COMPANY" ? companyId : "");
        setProfileId("");
      }}
      onEntityChange={setEntityId}
      onProfileIdChange={setProfileId}
    />
  );
}