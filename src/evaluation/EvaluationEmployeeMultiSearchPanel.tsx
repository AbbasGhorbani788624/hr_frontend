import { useQuery } from "@tanstack/react-query";
import { LoaderCircle, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Input } from "../components/ui/Input";
import { PaginationControls } from "../components/ui/PaginationControls";
import {
  listEvaluationEmployees,
  type EvaluationEmployee,
} from "./api";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type Props = {
  companyId: string;
  selectedEmployeeIds: string[];
  onAddEmployee: (employee: EvaluationEmployee) => void;
  onRemoveEmployee: (employeeId: string) => void;
  disabledEmployeeIds?: Set<string>;
  employeeLabel: (employee: EvaluationEmployee) => string;
};

export function EvaluationEmployeeMultiSearchPanel({
  companyId,
  selectedEmployeeIds,
  onAddEmployee,
  onRemoveEmployee,
  disabledEmployeeIds,
  employeeLabel,
}: Props) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  const remoteQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "scope-multi-employee-search",
      debouncedSearch,
      page,
    ],
    enabled: Boolean(companyId),
    staleTime: 20_000,
    queryFn: () =>
      listEvaluationEmployees(companyId, page, debouncedSearch),
  });

  const listItems = useMemo(() => {
    return (remoteQuery.data?.data ?? []).filter(
      (employee) =>
        employee.employmentStatus === "ACTIVE" &&
        !disabledEmployeeIds?.has(employee.id),
    );
  }, [remoteQuery.data, disabledEmployeeIds]);

  const totalPages = remoteQuery.data?.pagination?.totalPages ?? 1;

  const explicitSelected = selectedEmployeeIds;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
          aria-hidden
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.currentTarget?.value ?? "")}
          placeholder="نام، نام خانوادگی یا کد پرسنلی…"
          className="h-10 w-full rounded-xl border border-border bg-background py-1 pe-3 ps-10 text-sm"
        />
      </div>

      <p className="text-[11px] leading-5 text-text-secondary">
        نتیجه را انتخاب کنید تا مستقیماً به محدوده اضافه شود؛ نیازی به باز کردن
        درخت واحد نیست.
      </p>

      <ul className="max-h-[min(28rem,50vh)] space-y-0.5 overflow-y-auto overscroll-contain rounded-xl border border-border bg-background/40 p-2">
        {listItems.map((employee) => {
          const selected = selectedEmployeeIds.includes(employee.id);
          return (
            <li key={employee.id}>
              <button
                type="button"
                onClick={() => {
                  if (selected) {
                    onRemoveEmployee(employee.id);
                  } else {
                    onAddEmployee(employee);
                  }
                }}
                className={`w-full rounded-lg px-2.5 py-2 text-right text-xs leading-5 transition ${
                  selected
                    ? "bg-primary-light/25 font-semibold text-primary"
                    : "text-text-primary hover:bg-surface"
                }`}
              >
                <span className="block font-semibold">
                  {employeeLabel(employee)}
                </span>
                <span className="mt-0.5 block text-[10px] text-text-secondary">
                  {employee.orgContext?.workDepartmentName ?? "—"}
                  {employee.orgContext?.positionTitle
                    ? ` · ${employee.orgContext.positionTitle}`
                    : ""}
                  {employee.employeeCode
                    ? ` · ${toFarsiNumber(employee.employeeCode)}`
                    : ""}
                </span>
              </button>
            </li>
          );
        })}
        {remoteQuery.isLoading ? (
          <li className="flex items-center gap-2 px-2 py-3 text-xs text-text-secondary">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            در حال جستجو…
          </li>
        ) : null}
        {!remoteQuery.isLoading && listItems.length === 0 ? (
          <li className="px-2 py-4 text-center text-xs text-text-secondary">
            نتیجه‌ای یافت نشد.
          </li>
        ) : null}
      </ul>

      {totalPages > 1 ? (
        <PaginationControls
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  );
}