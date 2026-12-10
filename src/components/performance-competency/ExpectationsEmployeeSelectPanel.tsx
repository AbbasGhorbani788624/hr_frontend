import {
  EmployeeScopeSelector,
  type EmployeeScopeOption,
} from "./EmployeeScopeSelector";

type Props = {
  companyId: string;
  selectedEmployees: EmployeeScopeOption[];
  activeEmployeeId: string;
  onSelectionChange: (employees: EmployeeScopeOption[]) => void;
  onActiveEmployeeChange: (employeeId: string) => void;
};

export function ExpectationsEmployeeSelectPanel({
  companyId,
  selectedEmployees,
  activeEmployeeId,
  onSelectionChange,
  onActiveEmployeeChange,
}: Props) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <EmployeeScopeSelector
        companyId={companyId}
        selectedEmployees={selectedEmployees}
        activeEmployeeId={activeEmployeeId}
        onSelectionChange={onSelectionChange}
        onActiveEmployeeChange={onActiveEmployeeChange}
      />
    </div>
  );
}