import { CompetencyExpectationSourceSelect } from "./CompetencyExpectationSourceSelect";
import { PerformanceGoalSourceSelect } from "./PerformanceGoalSourceSelect";
import type { OrgScope } from "./types";

type ExpectationsOwnerPanelProps = {
  companyId: string;
  companyName: string;
  panelMode: "goals" | "competency";
  scope: OrgScope;
  entityId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
};

export function ExpectationsOwnerPanel({
  companyId,
  companyName,
  panelMode,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
}: ExpectationsOwnerPanelProps) {
  return (
    <div className="space-y-4">
      {panelMode === "competency" ? (
        <CompetencyExpectationSourceSelect
          companyId={companyId}
          companyName={companyName}
          scope={scope}
          entityId={entityId}
          onScopeChange={onScopeChange}
          onEntityChange={onEntityChange}
        />
      ) : (
        <PerformanceGoalSourceSelect
          companyId={companyId}
          companyName={companyName}
          scope={scope}
          entityId={entityId}
          onScopeChange={onScopeChange}
          onEntityChange={onEntityChange}
        />
      )}
    </div>
  );
}
