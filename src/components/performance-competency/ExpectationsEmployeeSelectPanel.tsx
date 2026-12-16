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
    <section
      className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
      aria-labelledby="competency-employee-step-title"
    >
      <p
        id="competency-employee-step-title"
        className="mb-3 text-xs font-semibold uppercase tracking-wide text-primary"
      >
        گام ۲ · انتخاب کارمندان
      </p>
      <p className="mb-4 text-xs leading-5 text-text-secondary">
        برای افزودن دسته‌ای چند نفر را تیک بزنید. برای مشاهده و ویرایش شایستگی
        یک نفر، نام او را به‌عنوان کارمند فعال انتخاب کنید.
      </p>
      <EmployeeScopeSelector
        companyId={companyId}
        selectedEmployees={selectedEmployees}
        activeEmployeeId={activeEmployeeId}
        onSelectionChange={onSelectionChange}
        onActiveEmployeeChange={onActiveEmployeeChange}
      />
    </section>
  );
}