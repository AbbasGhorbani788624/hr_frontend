import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, LoaderCircle, Search, X } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { useDebouncedSearch } from "../../hooks/useDebouncedSearch";
import { fetchAllActiveDepartments } from "../../lib/orgCatalogFetch";
import { Button } from "../ui/Button";

const EMPLOYEE_PAGE_SIZE = 100;
const MAX_EMPLOYEE_PAGES = 50;

export type EmployeeScopeOption = {
  id: string;
  name: string;
  employeeCode: string | null;
  jobTitle: string | null;
  positionTitle: string | null;
  departmentName: string | null;
};

type EmployeePage = {
  employees: EmployeeScopeOption[];
  pagination: {
    page: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

type EmployeeScopeSelectorProps = {
  companyId: string;
  selectedEmployees: EmployeeScopeOption[];
  activeEmployeeId: string;
  onSelectionChange: (employees: EmployeeScopeOption[]) => void;
  onActiveEmployeeChange: (employeeId: string) => void;
};

function employeeQueryKey(
  companyId: string,
  search: string,
  departmentId: string,
  page: number,
) {
  return [
    "company",
    companyId,
    "employee-scope-selector",
    search,
    departmentId,
    page,
  ] as const;
}

async function fetchEmployeePage(
  companyId: string,
  search: string,
  departmentId: string,
  page: number,
): Promise<EmployeePage> {
  const response = await api.get<{
    success: true;
    data: {
      id: string;
      employeeCode: string | null;
      person: { firstName: string; lastName: string };
      orgContext?: {
        jobTitle: string | null;
        positionTitle: string | null;
        workDepartmentName: string | null;
      } | null;
    }[];
    pagination: EmployeePage["pagination"];
  }>(`/companies/${encodeURIComponent(companyId)}/employees`, {
    params: {
      page,
      limit: EMPLOYEE_PAGE_SIZE,
      search: search || undefined,
      workDepartmentId: departmentId || undefined,
      includeOrgContext: true,
    },
  });

  return {
    employees: response.data.data.map((employee) => ({
      id: employee.id,
      name: `${employee.person.firstName} ${employee.person.lastName}`.trim(),
      employeeCode: employee.employeeCode,
      jobTitle: employee.orgContext?.jobTitle ?? null,
      positionTitle: employee.orgContext?.positionTitle ?? null,
      departmentName: employee.orgContext?.workDepartmentName ?? null,
    })),
    pagination: response.data.pagination,
  };
}

export function EmployeeScopeSelector({
  companyId,
  selectedEmployees,
  activeEmployeeId,
  onSelectionChange,
  onActiveEmployeeChange,
}: EmployeeScopeSelectorProps) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [departmentId, setDepartmentId] = useState("");
  const [selectAllError, setSelectAllError] = useState("");
  const [isSelectingAll, setIsSelectingAll] = useState(false);
  const { draft, setDraft, query: search } = useDebouncedSearch();

  const departmentsQuery = useQuery({
    queryKey: ["company", companyId, "departments", "all-active"],
    enabled: Boolean(companyId),
    queryFn: () => fetchAllActiveDepartments(companyId),
    staleTime: 5 * 60 * 1000,
  });

  const employeeQuery = useQuery({
    queryKey: employeeQueryKey(companyId, search, departmentId, page),
    enabled: Boolean(companyId) && !departmentsQuery.isLoading && !departmentsQuery.isError,
    queryFn: () => fetchEmployeePage(companyId, search, departmentId, page),
    staleTime: 30 * 1000,
  });

  const selectedIds = new Set(selectedEmployees.map((employee) => employee.id));

  const toggleEmployee = (employee: EmployeeScopeOption) => {
    const wasSelected = selectedIds.has(employee.id);
    const next = wasSelected
      ? selectedEmployees.filter((item) => item.id !== employee.id)
      : [...selectedEmployees, employee];
    onSelectionChange(next);
    onActiveEmployeeChange(
      wasSelected
        ? activeEmployeeId === employee.id
          ? next[0]?.id ?? ""
          : activeEmployeeId
        : employee.id,
    );
  };

  const selectAllFiltered = async () => {
    setSelectAllError("");
    setIsSelectingAll(true);
    try {
      const allEmployees: EmployeeScopeOption[] = [];
      let nextPage = 1;
      let hasNextPage = true;

      while (hasNextPage && nextPage <= MAX_EMPLOYEE_PAGES) {
        const result = await queryClient.fetchQuery({
          queryKey: employeeQueryKey(companyId, search, departmentId, nextPage),
          queryFn: () =>
            fetchEmployeePage(companyId, search, departmentId, nextPage),
          staleTime: 30 * 1000,
        });
        allEmployees.push(...result.employees);
        hasNextPage = result.pagination.hasNextPage;
        nextPage += 1;
      }

      if (hasNextPage) {
        throw new Error(
          "تعداد نتایج از سقف دریافت فعلی بیشتر است؛ لطفاً جستجو را محدودتر کنید.",
        );
      }

      const merged = new Map(
        selectedEmployees.map((employee) => [employee.id, employee]),
      );
      for (const employee of allEmployees) merged.set(employee.id, employee);
      onSelectionChange([...merged.values()]);
      if (!activeEmployeeId && allEmployees[0]) {
        onActiveEmployeeChange(allEmployees[0].id);
      }
    } catch (error) {
      setSelectAllError(
        getApiErrorMessage(error, "انتخاب همه نتایج انجام نشد."),
      );
    } finally {
      setIsSelectingAll(false);
    }
  };

  const currentPage = employeeQuery.data?.pagination;

  return (
    <section className="space-y-4 rounded-2xl border border-primary/20 bg-primary-light/10 p-4 sm:p-5">
      <header>
        <h2 className="text-base font-bold text-text-primary">
          انتخاب کارمند برای تعریف
        </h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          یک یا چند کارمند را انتخاب کنید. جستجو و فیلتر نتایج، انتخاب‌های قبلی
          شما را حذف نمی‌کند.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,0.7fr)]">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-text-primary">جستجوی کارمند</span>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={draft}
              onChange={(event) => {
                setDraft(event.currentTarget.value);
                setPage(1);
              }}
              placeholder="نام، نام خانوادگی یا کد پرسنلی"
              className="h-10 w-full rounded-xl border border-border bg-background py-2 pr-10 pl-3 text-sm"
            />
          </span>
        </label>

        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-text-primary">واحد سازمانی</span>
          <Select
            value={departmentId}
            onChange={(event) => {
              setDepartmentId(event.currentTarget.value);
              setPage(1);
            }}
            disabled={departmentsQuery.isLoading}
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
            aria-label="فیلتر واحد سازمانی"
          >
            <option value="">همه واحدها</option>
            {(departmentsQuery.data ?? []).map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </Select>
        </label>
      </div>

      {departmentsQuery.isError ? (
        <p className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
          {getApiErrorMessage(
            departmentsQuery.error,
            "بارگذاری واحدهای سازمانی ناموفق بود.",
          )}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-text-primary" aria-live="polite">
          {selectedEmployees.length} کارمند انتخاب شده
        </p>
        <Button
          type="button"
          onClick={() => void selectAllFiltered()}
          disabled={
            isSelectingAll ||
            employeeQuery.isLoading ||
            !employeeQuery.data?.pagination.total
          }
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs font-medium text-text-primary disabled:opacity-50"
        >
          {isSelectingAll ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          انتخاب همه نتایج جستجو
        </Button>
      </div>

      {selectAllError ? (
        <p className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm text-danger" role="alert">
          {selectAllError}
        </p>
      ) : null}

      <ul className="max-h-[28rem] space-y-2 overflow-y-auto" aria-label="فهرست کارمندان">
        {employeeQuery.isLoading ? (
          <li className="flex items-center justify-center gap-2 rounded-xl border border-border bg-background p-8 text-sm text-text-secondary" role="status">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            در حال دریافت کارمندان…
          </li>
        ) : employeeQuery.isError ? (
          <li className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
            {getApiErrorMessage(
              employeeQuery.error,
              "بارگذاری فهرست کارمندان ناموفق بود.",
            )}
          </li>
        ) : employeeQuery.data?.employees.length ? (
          employeeQuery.data.employees.map((employee) => {
            const isSelected = selectedIds.has(employee.id);
            return (
              <li key={employee.id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-primary/40">
                  <Input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleEmployee(employee)}
                    className="mt-1 size-4 accent-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-semibold text-text-primary">
                        {employee.name || "نام ثبت نشده"}
                      </span>
                      {employee.employeeCode ? (
                        <span className="text-xs text-text-secondary">
                          کد پرسنلی: {employee.employeeCode}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 grid gap-x-4 gap-y-1 text-xs text-text-secondary sm:grid-cols-3">
                      <span>شغل: {employee.jobTitle ?? "ثبت نشده"}</span>
                      <span>واحد: {employee.departmentName ?? "ثبت نشده"}</span>
                      <span>پست: {employee.positionTitle ?? "ثبت نشده"}</span>
                    </span>
                  </span>
                  {isSelected ? (
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  ) : null}
                </label>
              </li>
            );
          })
        ) : (
          <li className="rounded-xl border border-dashed border-border bg-background p-8 text-center text-sm text-text-secondary">
            کارمندی با این عبارت جستجو پیدا نشد.
          </li>
        )}
      </ul>

      {currentPage && currentPage.totalPages > 1 ? (
        <nav className="flex items-center justify-between gap-3" aria-label="صفحه‌بندی کارمندان">
          <Button
            type="button"
            onClick={() => setPage((value) => Math.max(1, value - 1))}
            disabled={!currentPage.hasPreviousPage}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs disabled:opacity-50"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
            قبلی
          </Button>
          <span className="text-xs text-text-secondary">
            صفحه {currentPage.page} از {currentPage.totalPages} ·{" "}
            {currentPage.total} نتیجه
          </span>
          <Button
            type="button"
            onClick={() => setPage((value) => value + 1)}
            disabled={!currentPage.hasNextPage}
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs disabled:opacity-50"
          >
            بعدی
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
        </nav>
      ) : null}

      {selectedEmployees.length ? (
        <div className="space-y-2 rounded-xl border border-border bg-background p-3">
          <p className="text-xs font-semibold text-text-primary">
            انتخاب‌های شما ({selectedEmployees.length})
          </p>
          <ul className="flex flex-wrap gap-2">
            {selectedEmployees.map((employee) => (
              <li key={employee.id}>
                <Button
                  type="button"
                  onClick={() => toggleEmployee(employee)}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-text-primary hover:border-danger/40"
                  aria-label={`حذف ${employee.name} از انتخاب‌ها`}
                >
                  <span className="truncate">{employee.name}</span>
                  {employee.employeeCode ? (
                    <span className="text-text-secondary">
                      ({employee.employeeCode})
                    </span>
                  ) : null}
                  <X className="size-3.5 shrink-0" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
