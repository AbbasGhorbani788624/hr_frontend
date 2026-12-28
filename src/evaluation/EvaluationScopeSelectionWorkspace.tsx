import { useCallback, useRef, useState } from "react";
import type {
  EvaluationDepartment,
  EvaluationEmployee,
  EvaluationRelationship,
} from "./api";
import { EvaluationOrgUnitScopeTree } from "./EvaluationOrgUnitScopeTree";
import {
  EvaluationScopeUnifiedSearchBar,
  type ScopeSearchNavigateTarget,
} from "./EvaluationScopeUnifiedSearchBar";
import { EvaluationScopeSelectionSummary } from "./EvaluationScopeSelectionSummary";
import type { TopDownDepartmentScope } from "./topDownDepartmentScope";

export type EvaluationScopeSelectionWorkspaceProps = {
  companyId: string;
  relationship: EvaluationRelationship;
  departments: EvaluationDepartment[];
  departmentIds: string[];
  onDepartmentIdsChange: (ids: string[]) => void;
  employeeIds: string[];
  onEmployeeIdsChange: (ids: string[]) => void;
  excludeEmployeeIds?: readonly string[];
  topDownDepartmentScopes?: TopDownDepartmentScope[];
  onTopDownDepartmentIncludeDescendantsChange?: (
    departmentId: string,
    includeDescendants: boolean,
  ) => void;
  personRoleLabel?: string;
  effectivePeopleCount: number | null;
  effectivePeopleLoading: boolean;
  validAssignmentCount: number | null;
  assignmentPreviewLoading: boolean;
  employeeLabel: (employee: EvaluationEmployee) => string;
};

export function EvaluationScopeSelectionWorkspace({
  companyId,
  relationship,
  departments,
  departmentIds,
  onDepartmentIdsChange,
  employeeIds,
  onEmployeeIdsChange,
  excludeEmployeeIds = [],
  topDownDepartmentScopes = [],
  onTopDownDepartmentIncludeDescendantsChange,
  personRoleLabel = "ارزیابی‌شونده",
  effectivePeopleCount,
  effectivePeopleLoading,
  validAssignmentCount,
  assignmentPreviewLoading,
  employeeLabel,
}: EvaluationScopeSelectionWorkspaceProps) {
  const [searchNavigateTarget, setSearchNavigateTarget] =
    useState<ScopeSearchNavigateTarget | null>(null);
  const [membersDrawerDepartmentId, setMembersDrawerDepartmentId] = useState<
    string | null
  >(null);
  const [explicitEmployees, setExplicitEmployees] = useState<
    { id: string; label: string }[]
  >([]);
  const departmentActionsRef = useRef<{
    removeDepartment: (departmentId: string) => Promise<void>;
    removeEmployee: (employeeId: string) => void;
  } | null>(null);
  const treeScrollRef = useRef<HTMLDivElement>(null);

  const removeExplicitEmployee = useCallback((employeeId: string) => {
    setExplicitEmployees((current) =>
      current.filter((item) => item.id !== employeeId),
    );
    departmentActionsRef.current?.removeEmployee(employeeId);
  }, []);

  const removeDepartment = useCallback(async (departmentId: string) => {
    if (departmentActionsRef.current) {
      await departmentActionsRef.current.removeDepartment(departmentId);
      return;
    }
    onDepartmentIdsChange(departmentIds.filter((id) => id !== departmentId));
  }, [departmentIds, onDepartmentIdsChange]);

  const handleNavigate = useCallback((target: ScopeSearchNavigateTarget) => {
    setSearchNavigateTarget({ ...target });
  }, []);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(14rem,17rem)]">
      <div className="min-w-0 space-y-3">
        <EvaluationScopeUnifiedSearchBar
          companyId={companyId}
          departments={departments}
          employeeLabel={employeeLabel}
          onNavigate={handleNavigate}
        />
        <p className="text-[11px] leading-5 text-text-secondary">
          درخت کامل سازمان را ببینید و مثل قبل واحد/فرد را انتخاب کنید؛ با
          جستجو به همان نقطه در درخت می‌روید.
        </p>
        <EvaluationOrgUnitScopeTree
          companyId={companyId}
          departments={departments}
          departmentIds={departmentIds}
          onDepartmentIdsChange={onDepartmentIdsChange}
          employeeIds={employeeIds}
          onEmployeeIdsChange={onEmployeeIdsChange}
          relationship={relationship}
          personRoleLabel={personRoleLabel}
          excludeEmployeeIds={excludeEmployeeIds}
          topDownDepartmentScopes={topDownDepartmentScopes}
          onTopDownDepartmentIncludeDescendantsChange={
            onTopDownDepartmentIncludeDescendantsChange
          }
          layout="compose"
          composeVariant="classic"
          filterTreeBySearch={false}
          searchNavigateTarget={searchNavigateTarget}
          onSearchNavigateComplete={() => setSearchNavigateTarget(null)}
          membersDrawerDepartmentId={membersDrawerDepartmentId}
          onMembersDrawerDepartmentIdChange={setMembersDrawerDepartmentId}
          scrollContainerRef={treeScrollRef}
          registerDepartmentActions={(actions) => {
            departmentActionsRef.current = actions;
          }}
        />
      </div>

      <EvaluationScopeSelectionSummary
        departments={departments}
        departmentIds={departmentIds}
        explicitEmployees={explicitEmployees}
        effectivePeopleCount={effectivePeopleCount}
        effectivePeopleLoading={effectivePeopleLoading}
        validAssignmentCount={validAssignmentCount}
        assignmentPreviewLoading={assignmentPreviewLoading}
        relationshipIsTopDown={relationship === "TOP_DOWN"}
        topDownDepartmentScopes={topDownDepartmentScopes}
        onRemoveDepartment={(id) => {
          void removeDepartment(id);
        }}
        onRemoveExplicitEmployee={removeExplicitEmployee}
        onOpenUnitMembers={(id) => setMembersDrawerDepartmentId(id)}
        onToggleIncludeDescendants={onTopDownDepartmentIncludeDescendantsChange}
      />
    </div>
  );
}