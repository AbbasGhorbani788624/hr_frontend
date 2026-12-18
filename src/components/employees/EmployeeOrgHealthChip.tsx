import {
  getEmployeeOrgHealth,
  type EmployeeOrgContextForHealth,
} from "./employeeOrgHealth";

type EmployeeOrgHealthChipProps = {
  orgContext: EmployeeOrgContextForHealth | null | undefined;
};

const levelClassName = {
  complete: "bg-success/10 text-success",
  partial: "bg-warning/10 text-warning",
  minimal: "bg-background text-text-secondary",
} as const;

export function EmployeeOrgHealthChip({ orgContext }: EmployeeOrgHealthChipProps) {
  const { level, label } = getEmployeeOrgHealth(orgContext);

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${levelClassName[level]}`}
      title={label}
    >
      {label}
    </span>
  );
}