import { Link } from "react-router";
import type { EvaluationDepartment, EvaluationEmployee, EvaluationRelationship } from "./api";
import { getEvaluationErrorMessage } from "./evaluationErrorCopy";
import { EvaluationScopeSelectionWorkspace } from "./EvaluationScopeSelectionWorkspace";
import { getDepartmentSubtreeIds } from "./orgDepartmentTree";
import type { TopDownDepartmentScope } from "./topDownDepartmentScope";

export type EvaluationParticipantScopePanelProps = {
  companyId: string;
  relationship: EvaluationRelationship;
  departments: EvaluationDepartment[];
  departmentsLoading: boolean;
  departmentsError: unknown;
  departmentIds: string[];
  onDepartmentIdsChange: (ids: string[]) => void;
  employeeIds: string[];
  onEmployeeIdsChange: (ids: string[]) => void;
  seedEvaluatorEmployeeId: string;
  onSeedEvaluatorEmployeeIdChange: (id: string) => void;
  externalContact: { displayName: string; email: string };
  onExternalContactChange: (value: { displayName: string; email: string }) => void;
  excludeEvaluateeEmployeeIds?: readonly string[];
  topDownDepartmentScopes?: TopDownDepartmentScope[];
  onTopDownDepartmentIncludeDescendantsChange?: (
    departmentId: string,
    includeDescendants: boolean,
  ) => void;
  effectivePeopleCount?: number | null;
  effectivePeopleLoading?: boolean;
  validAssignmentCount?: number | null;
  assignmentPreviewLoading?: boolean;
  employeeLabel?: (employee: EvaluationEmployee) => string;
};

export function EvaluationParticipantScopePanel({
  companyId,
  relationship,
  departments,
  departmentsLoading,
  departmentsError,
  departmentIds,
  onDepartmentIdsChange,
  employeeIds,
  onEmployeeIdsChange,
  seedEvaluatorEmployeeId: _seedEvaluatorEmployeeId,
  onSeedEvaluatorEmployeeIdChange: _onSeedEvaluatorEmployeeIdChange,
  externalContact: _externalContact,
  onExternalContactChange: _onExternalContactChange,
  excludeEvaluateeEmployeeIds = [],
  topDownDepartmentScopes = [],
  onTopDownDepartmentIncludeDescendantsChange,
  effectivePeopleCount = null,
  effectivePeopleLoading = false,
  validAssignmentCount = null,
  assignmentPreviewLoading = false,
  employeeLabel = defaultEmployeeLabel,
}: EvaluationParticipantScopePanelProps) {
  void _seedEvaluatorEmployeeId;
  void _onSeedEvaluatorEmployeeIdChange;
  void _externalContact;
  void _onExternalContactChange;
  const salesDepartmentId = departments.find((d) => d.isSalesUnit)?.id;

  if (departmentsLoading) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        در حال دریافت واحدها…
      </p>
    );
  }
  if (departmentsError) {
    return (
      <p className="text-sm text-danger" role="alert">
        {getEvaluationErrorMessage(
          departmentsError,
          "دریافت واحدهای سازمانی انجام نشد.",
        )}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {relationship === "EXTERNAL_CUSTOMER" && !salesDepartmentId ? (
        <p className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs text-warning">
          واحد فروش در شرکت تعریف نشده است؛ بدون آن نمی‌توان ارزیاب (کارمند
          فروش) تعیین کرد. در{" "}
          <Link to="/structure" className="font-semibold underline">
            ساختار سازمان
          </Link>
          ، هنگام ایجاد یا ویرایش واحد، گزینهٔ «نماینده مشتری» را فعال کنید.
        </p>
      ) : null}
      <EvaluationScopeSelectionWorkspace
        key={relationship}
        companyId={companyId}
        relationship={relationship}
        departments={departments}
        departmentIds={departmentIds}
        onDepartmentIdsChange={onDepartmentIdsChange}
        employeeIds={employeeIds}
        onEmployeeIdsChange={onEmployeeIdsChange}
        excludeEmployeeIds={
          relationship === "TOP_DOWN" ? excludeEvaluateeEmployeeIds : []
        }
        topDownDepartmentScopes={
          relationship === "TOP_DOWN" ? topDownDepartmentScopes : []
        }
        onTopDownDepartmentIncludeDescendantsChange={
          relationship === "TOP_DOWN"
            ? onTopDownDepartmentIncludeDescendantsChange
            : undefined
        }
        personRoleLabel="ارزیابی‌شونده"
        effectivePeopleCount={effectivePeopleCount}
        effectivePeopleLoading={effectivePeopleLoading}
        validAssignmentCount={validAssignmentCount}
        assignmentPreviewLoading={assignmentPreviewLoading}
        employeeLabel={employeeLabel}
      />
    </div>
  );
}

function defaultEmployeeLabel(employee: EvaluationEmployee) {
  const name = `${employee.person.firstName} ${employee.person.lastName}`.trim();
  return name || employee.id;
}

export function isScopeReady(
  relationship: EvaluationRelationship,
  departmentIds: string[],
  employeeIds: string[],
  salesDepartmentId?: string,
  _seedEvaluatorEmployeeId?: string,
  topDownAssignmentMode?: "HIERARCHY" | "UNIT_DELEGATED",
  topDownDelegatedEvaluatorEmployeeId?: string,
) {
  if (
    relationship === "TOP_DOWN" &&
    topDownAssignmentMode === "UNIT_DELEGATED"
  ) {
    return (
      Boolean(topDownDelegatedEvaluatorEmployeeId?.trim()) &&
      departmentIds.length > 0
    );
  }
  const hasTargets =
    departmentIds.length > 0 || employeeIds.length > 0;
  if (relationship === "EXTERNAL_CUSTOMER") {
    return Boolean(salesDepartmentId) && hasTargets;
  }
  return hasTargets;
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export { getDepartmentSubtreeIds };