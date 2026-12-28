import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, X } from "lucide-react";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../components/ui/Button";
import { PaginationControls } from "../components/ui/PaginationControls";
import {
  listAllEvaluationEmployees,
  type EvaluationDepartment,
  type EvaluationEmployee,
  type EvaluationRelationship,
} from "./api";
import { sortEmployeesByManagerHierarchy } from "./evaluationEmployeeOrder";
import { toFarsiNumber } from "../utils/TofarsiNumber";
const PAGE_SIZE = 100;

function employeeLabel(employee: EvaluationEmployee) {
  const name = `${employee.person.firstName} ${employee.person.lastName}`.trim();
  return employee.employeeCode
    ? `${name} (${toFarsiNumber(employee.employeeCode)})`
    : name;
}

type Props = {
  open: boolean;
  onClose: () => void;
  companyId: string;
  department: EvaluationDepartment | null;
  departments: EvaluationDepartment[];
  relationship: EvaluationRelationship;
  employeeIds: string[];
  departmentIds: string[];
  personRoleLabel: string;
  excludeEmployeeIds: readonly string[];
  onToggleMember: (departmentId: string, employeeId: string) => void;
};

export function EvaluationScopeUnitMembersDrawer({
  open,
  onClose,
  companyId,
  department,
  relationship,
  employeeIds,
  departmentIds,
  personRoleLabel,
  excludeEmployeeIds,
  onToggleMember,
}: Props) {
  const [page, setPage] = useState(1);
  const departmentId = department?.id ?? "";

  const membersQuery = useQuery({
    queryKey: ["evaluation", companyId, "scope-unit-drawer", departmentId],
    enabled: open && Boolean(companyId && departmentId),
    queryFn: () =>
      listAllEvaluationEmployees(companyId, "", departmentId),
  });

  const excluded = useMemo(
    () => new Set(excludeEmployeeIds),
    [excludeEmployeeIds],
  );

  const sortedMembers = useMemo(() => {
    return sortEmployeesByManagerHierarchy(
      (membersQuery.data?.data ?? []).filter(
        (employee) =>
          employee.employmentStatus === "ACTIVE" && !excluded.has(employee.id),
      ),
    );
  }, [membersQuery.data?.data, excluded]);

  const totalPages = Math.max(1, Math.ceil(sortedMembers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageMembers = sortedMembers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  if (!open || !department) {
    return null;
  }

  const unitSelected = departmentIds.includes(department.id);

  return createPortal(
  <div
    className="fixed inset-0 z-[8000] flex justify-start bg-black/40 p-0 sm:p-3"
    role="presentation"
    onClick={onClose}
  >
    <aside
      className="flex h-full w-full max-w-md flex-col border-border bg-surface shadow-xl sm:rounded-xl sm:border"
      role="dialog"
      aria-labelledby="scope-unit-drawer-title"
      onClick={(event) => event.stopPropagation()}
      dir="rtl"
    >
      <header className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h2
            id="scope-unit-drawer-title"
            className="text-sm font-bold text-text-primary"
          >
            {department.name}
          </h2>
          <p className="mt-1 text-[11px] text-text-secondary">
            {unitSelected
              ? "واحد انتخاب شده؛ اعضای تیک‌خورده در محدوده هستند."
              : "برای افزودن تکی، هر فرد را تیک بزنید."}
          </p>
        </div>
        <Button
          type="button"
          onClick={onClose}
          className="size-9 shrink-0 rounded-lg border border-border p-0 text-text-secondary"
          aria-label="بستن"
        >
          <X className="mx-auto size-4" aria-hidden />
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {membersQuery.isLoading ? (
          <p className="flex items-center gap-2 text-xs text-text-secondary">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            در حال بارگذاری اعضا…
          </p>
        ) : sortedMembers.length === 0 ? (
          <p className="text-xs text-text-secondary">
            کارمند فعالی در این واحد نیست.
          </p>
        ) : (
          <ul className="space-y-1">
            {pageMembers.map((employee) => (
              <li key={employee.id}>
                <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-transparent px-2 py-1.5 hover:border-border hover:bg-background/60">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 accent-primary"
                    checked={employeeIds.includes(employee.id)}
                    onChange={() => onToggleMember(department.id, employee.id)}
                  />
                  <span className="min-w-0 text-[11px] leading-5">
                    <span className="font-semibold text-text-primary">
                      {employeeLabel(employee)}
                    </span>
                    {employee.orgContext?.positionTitle ? (
                      <span className="mt-0.5 block text-text-secondary">
                        {employee.orgContext.positionTitle}
                      </span>
                    ) : null}
                    <span className="mt-0.5 block text-text-secondary">
                      {personRoleLabel}
                      {relationship === "TOP_DOWN"
                        ? ` · ارزیاب پیشنهادی: ${employee.orgContext?.directManagerName ?? "—"}`
                        : ""}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 ? (
        <footer className="border-t border-border px-4 py-2">
          <PaginationControls
            page={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </footer>
      ) : null}
    </aside>
  </div>,
  document.body,
  );
}