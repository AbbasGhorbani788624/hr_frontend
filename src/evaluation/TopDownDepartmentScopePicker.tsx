import type { EvaluationDepartment } from "./api";
import { EvaluationParticipantScopePanel } from "./EvaluationParticipantScopePanel";

type TopDownDepartmentScopePickerProps = {
  companyId: string;
  departments: EvaluationDepartment[];
  departmentsLoading: boolean;
  departmentsError: unknown;
  selectedDepartmentIds: string[];
  onSelectedDepartmentIdsChange: (ids: string[]) => void;
  selectedEmployeeIds: string[];
  onSelectedEmployeeIdsChange: (ids: string[]) => void;
};

/** @deprecated استفاده از EvaluationParticipantScopePanel با relationship TOP_DOWN */
export function TopDownDepartmentScopePicker({
  companyId,
  departments,
  departmentsLoading,
  departmentsError,
  selectedDepartmentIds,
  onSelectedDepartmentIdsChange,
  selectedEmployeeIds,
  onSelectedEmployeeIdsChange,
}: TopDownDepartmentScopePickerProps) {
  return (
    <EvaluationParticipantScopePanel
      companyId={companyId}
      relationship="TOP_DOWN"
      departments={departments}
      departmentsLoading={departmentsLoading}
      departmentsError={departmentsError}
      departmentIds={selectedDepartmentIds}
      onDepartmentIdsChange={onSelectedDepartmentIdsChange}
      employeeIds={selectedEmployeeIds}
      onEmployeeIdsChange={onSelectedEmployeeIdsChange}
      seedEvaluatorEmployeeId=""
      onSeedEvaluatorEmployeeIdChange={() => {}}
      externalContact={{ displayName: "", email: "" }}
      onExternalContactChange={() => {}}
    />
  );
}