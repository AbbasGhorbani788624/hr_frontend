import { useState } from "react";
import { CompetencyExpectationsTab } from "./CompetencyExpectationsTab";
import type { OrgScope } from "./types";

type CompetencyProfilesTabProps = {
  companyId: string;
  companyName: string;
};

/** @deprecated name — UI is «شایستگی‌ها» */
export function CompetencyProfilesTab({
  companyId,
  companyName,
}: CompetencyProfilesTabProps) {
  const [scope, setScope] = useState<OrgScope>("COMPANY");
  const [entityId, setEntityId] = useState(companyId);

  return (
    <CompetencyExpectationsTab
      companyId={companyId}
      companyName={companyName}
      scope={scope}
      entityId={entityId}
      onScopeChange={(next) => {
        setScope(next);
        setEntityId(next === "COMPANY" ? companyId : "");
      }}
      onEntityChange={setEntityId}
    />
  );
}