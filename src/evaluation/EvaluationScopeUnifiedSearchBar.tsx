import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Input } from "../components/ui/Input";
import type { EvaluationDepartment, EvaluationEmployee } from "./api";
import { listEvaluationEmployees } from "./api";
import { departmentMatchesSearch } from "./orgDepartmentTree";
import { toFarsiNumber } from "../utils/TofarsiNumber";

export type ScopeSearchNavigateTarget = {
  departmentId: string;
  employeeId?: string;
};

type Props = {
  companyId: string;
  departments: EvaluationDepartment[];
  employeeLabel: (employee: EvaluationEmployee) => string;
  onNavigate: (target: ScopeSearchNavigateTarget) => void;
};

function resolveDepartmentIdForEmployee(
  employee: EvaluationEmployee,
  departments: EvaluationDepartment[],
): string | null {
  const name = employee.orgContext?.workDepartmentName?.trim();
  if (!name) {
    return null;
  }
  return departments.find((department) => department.name === name)?.id ?? null;
}

export function EvaluationScopeUnifiedSearchBar({
  companyId,
  departments,
  employeeLabel,
  onNavigate,
}: Props) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const normalized = debounced.toLowerCase();

  const departmentHits = useMemo(() => {
    if (normalized.length < 2) {
      return [];
    }
    return departments
      .filter((department) => departmentMatchesSearch(department, normalized))
      .slice(0, 8);
  }, [departments, normalized]);

  const employeeQuery = useQuery({
    queryKey: ["evaluation", companyId, "scope-unified-search", debounced],
    enabled: Boolean(companyId) && debounced.length >= 2,
    staleTime: 15_000,
    queryFn: () => listEvaluationEmployees(companyId, 1, debounced),
  });

  const employeeHits = useMemo(() => {
    return (employeeQuery.data?.data ?? [])
      .filter((employee) => employee.employmentStatus === "ACTIVE")
      .slice(0, 8);
  }, [employeeQuery.data]);

  const hasResults = departmentHits.length > 0 || employeeHits.length > 0;

  const pickDepartment = (departmentId: string) => {
    onNavigate({ departmentId });
    setOpen(false);
    setQuery("");
    setDebounced("");
  };

  const [employeeResolveError, setEmployeeResolveError] = useState<
    string | null
  >(null);

  const pickEmployee = (employee: EvaluationEmployee) => {
    const departmentId = resolveDepartmentIdForEmployee(employee, departments);
    if (!departmentId) {
      setEmployeeResolveError(
        "واحد این فرد در ساختار یافت نشد؛ نام واحد سازمانی او را در ساختار تنظیم کنید.",
      );
      return;
    }
    setEmployeeResolveError(null);
    onNavigate({ departmentId, employeeId: employee.id });
    setOpen(false);
    setQuery("");
    setDebounced("");
  };

  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
        aria-hidden
      />
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.currentTarget?.value ?? "");
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="جستجو در ساختار: نام واحد، نام یا کد پرسنلی…"
        className="h-10 w-full rounded-xl border border-border bg-input py-1 pe-3 ps-10 text-sm"
        aria-autocomplete="list"
        aria-expanded={open && hasResults}
      />

      {employeeResolveError ? (
        <p className="mt-1 text-[11px] text-warning" role="alert">
          {employeeResolveError}
        </p>
      ) : null}

      {open && debounced.length >= 2 ? (
        <UnifiedSearchResultsPanel
          hasResults={hasResults}
          isLoading={employeeQuery.isLoading}
          departmentHits={departmentHits}
          employeeHits={employeeHits}
          employeeLabel={employeeLabel}
          onPickDepartment={pickDepartment}
          onPickEmployee={pickEmployee}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}

function UnifiedSearchResultsPanel({
  hasResults,
  isLoading,
  departmentHits,
  employeeHits,
  employeeLabel,
  onPickDepartment,
  onPickEmployee,
  onClose,
}: {
  hasResults: boolean;
  isLoading: boolean;
  departmentHits: EvaluationDepartment[];
  employeeHits: EvaluationEmployee[];
  employeeLabel: (employee: EvaluationEmployee) => string;
  onPickDepartment: (id: string) => void;
  onPickEmployee: (employee: EvaluationEmployee) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onDoc = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("[data-scope-unified-search]")) {
        return;
      }
      onClose();
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [onClose]);

  return (
    <div
      data-scope-unified-search
      className="absolute inset-x-0 top-[calc(100%+4px)] z-20 max-h-64 overflow-y-auto rounded-xl border border-border bg-surface p-2 shadow-lg"
      role="listbox"
    >
      {isLoading ? (
        <p className="flex items-center gap-2 px-2 py-2 text-xs text-text-secondary">
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          در حال جستجو…
        </p>
      ) : null}
      {departmentHits.length > 0 ? (
        <p className="px-2 pb-1 pt-1 text-[10px] font-semibold text-text-secondary">
          واحدها
        </p>
      ) : null}
      {departmentHits.map((department) => (
        <button
          key={department.id}
          type="button"
          role="option"
          className="w-full rounded-lg px-2 py-2 text-right text-xs hover:bg-surface-hover"
          onClick={() => onPickDepartment(department.id)}
        >
          <span className="font-semibold text-text-primary">{department.name}</span>
          <span className="mt-0.5 block text-[10px] text-text-secondary">
            رفتن به واحد در درخت
          </span>
        </button>
      ))}
      {employeeHits.length > 0 ? (
        <p className="px-2 pb-1 pt-2 text-[10px] font-semibold text-text-secondary">
          افراد
        </p>
      ) : null}
      {employeeHits.map((employee) => {
        const deptName = employee.orgContext?.workDepartmentName ?? "واحد نامشخص";
        return (
          <button
            key={employee.id}
            type="button"
            role="option"
            className="w-full rounded-lg px-2 py-2 text-right text-xs hover:bg-surface-hover"
            onClick={() => onPickEmployee(employee)}
          >
            <span className="font-semibold text-text-primary">
              {employeeLabel(employee)}
            </span>
            <span className="mt-0.5 block text-[10px] text-text-secondary">
              {deptName}
              {employee.orgContext?.positionTitle
                ? ` · ${employee.orgContext.positionTitle}`
                : ""}
              {employee.employeeCode
                ? ` · ${toFarsiNumber(employee.employeeCode)}`
                : ""}
            </span>
          </button>
        );
      })}
      {!isLoading && !hasResults ? (
        <p className="px-2 py-3 text-center text-xs text-text-secondary">
          نتیجه‌ای یافت نشد.
        </p>
      ) : null}
    </div>
  );
}