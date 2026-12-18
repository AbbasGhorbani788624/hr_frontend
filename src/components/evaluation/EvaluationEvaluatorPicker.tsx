import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Input } from "../ui/Input";
import { PaginationControls } from "../ui/PaginationControls";
import type {
  EvaluationDepartment,
  EvaluationEmployee,
} from "../../evaluation/api";
import { listEligibleEvaluators } from "../../evaluation/api";
import { resolveEmployeePersonName } from "../../evaluation/employeeDisplayName";
import { employeeEvaluatorOptionLabel } from "../../evaluation/topDownScopeEmployees";

type RowLike = {
  key: string;
  evaluateeEmployeeId: string;
  evaluateeName: string;
  evaluateeDepartmentName: string | null;
  evaluatorEmployeeId: string;
  evaluatorName: string;
  warningCode: string | null;
};

type PanelGeometry = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

const PANEL_Z_INDEX = 9999;
const PANEL_ESTIMATE_HEIGHT = 300;

function computePanelGeometry(
  trigger: HTMLElement,
  panelHeight: number,
): PanelGeometry {
  const rect = trigger.getBoundingClientRect();
  const margin = 8;
  const width = Math.max(rect.width, 300);
  let left = rect.left;
  if (left + width > window.innerWidth - margin) {
    left = window.innerWidth - width - margin;
  }
  left = Math.max(margin, left);
  const maxHeight = Math.min(360, window.innerHeight - margin * 2);
  const effectiveHeight = Math.min(Math.max(panelHeight, 120), maxHeight);
  let top = rect.bottom + 6;
  if (top + effectiveHeight > window.innerHeight - margin) {
    top = rect.top - effectiveHeight - 6;
  }
  top = Math.max(margin, Math.min(top, window.innerHeight - effectiveHeight - margin));
  return { top, left, width, maxHeight };
}

type EvaluatorSearchDropdownProps = {
  row: RowLike;
  scopeEmployees: EvaluationEmployee[];
  companyAdmins: EvaluationEmployee[];
  companyAdminIds: Set<string>;
  employeeLabel: (employee: EvaluationEmployee) => string;
  onSelect: (evaluatorId: string, evaluatorName: string) => void;
  companyId: string;
  relationship:
    | "TOP_DOWN"
    | "BOTTOM_UP"
    | "PEER"
    | "INTERNAL_CUSTOMER"
    | "EXTERNAL_CUSTOMER";
  startDate: string;
  departmentIds: string[];
  topDownAllEvaluatedByUnitManager: boolean;
  searchPlaceholder: string;
  panelHint?: string;
  triggerDisplayName: string;
};

function EvaluatorSearchDropdown({
  row,
  scopeEmployees,
  companyAdmins,
  companyAdminIds,
  employeeLabel,
  onSelect,
  companyId,
  relationship,
  startDate,
  departmentIds,
  topDownAllEvaluatedByUnitManager,
  searchPlaceholder,
  panelHint,
  triggerDisplayName,
}: EvaluatorSearchDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [geometry, setGeometry] = useState<PanelGeometry | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!open) {
      return;
    }
    setPage(1);
  }, [debouncedSearch, open, row.evaluateeEmployeeId]);

  const remoteQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "eligible-evaluators",
      relationship,
      row.evaluateeEmployeeId,
      startDate,
      departmentIds,
      debouncedSearch,
      page,
      row.evaluatorEmployeeId,
      topDownAllEvaluatedByUnitManager,
    ],
    enabled: Boolean(startDate) && (open || Boolean(row.evaluatorEmployeeId)),
    staleTime: 30_000,
    queryFn: () =>
      listEligibleEvaluators(companyId, {
        evaluateeEmployeeId: row.evaluateeEmployeeId,
        relationship,
        startDate,
        search: debouncedSearch,
        page,
        departmentIds,
        currentEvaluatorId:
          relationship === "BOTTOM_UP" && row.evaluatorEmployeeId
            ? row.evaluatorEmployeeId
            : undefined,
        topDownAllEvaluatedByUnitManager:
          relationship === "TOP_DOWN" ? topDownAllEvaluatedByUnitManager : undefined,
      }),
  });

  const remoteItems = remoteQuery.data?.data ?? [];
  const listItems = useMemo(() => {
    const map = new Map<string, EvaluationEmployee>();
    for (const employee of remoteItems) {
      map.set(employee.id, employee);
    }
    const mergeEmployee = (employee: EvaluationEmployee | undefined) => {
      if (
        employee &&
        employee.id !== row.evaluateeEmployeeId &&
        employee.employmentStatus === "ACTIVE"
      ) {
        map.set(employee.id, employee);
      }
    };
    if (row.evaluatorEmployeeId && !map.has(row.evaluatorEmployeeId)) {
      const current = [...scopeEmployees, ...companyAdmins].find(
        (item) => item.id === row.evaluatorEmployeeId,
      );
      mergeEmployee(
        current ?? {
          id: row.evaluatorEmployeeId,
          employeeCode: null,
          employmentStatus: "ACTIVE",
          person: { firstName: row.evaluatorName, lastName: "" },
          orgContext: null,
        },
      );
    }
    return [...map.values()];
  }, [
    remoteItems,
    row.evaluatorEmployeeId,
    row.evaluatorName,
    row.evaluateeEmployeeId,
    scopeEmployees,
    companyAdmins,
  ]);
  const totalPages = remoteQuery.data?.pagination?.totalPages ?? 1;

  const repositionPanel = () => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }
    const measured = panelRef.current?.offsetHeight ?? PANEL_ESTIMATE_HEIGHT;
    setGeometry(computePanelGeometry(trigger, measured));
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const onReflow = () => repositionPanel();
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, true);
    return () => {
      window.removeEventListener("resize", onReflow);
      window.removeEventListener("scroll", onReflow, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onDoc = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    repositionPanel();
  }, [open, listItems.length, search, debouncedSearch, panelHint, remoteQuery.isFetching]);

  const pick = (employee: EvaluationEmployee) => {
    onSelect(employee.id, employeeLabel(employee));
    setOpen(false);
    setSearch("");
    setGeometry(null);
  };

  const displayName = triggerDisplayName.trim() || "انتخاب ارزیاب";

  const panel = open
    ? createPortal(
        <div
          ref={panelRef}
          className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface p-3 shadow-md"
          style={{
            position: "fixed",
            top: geometry?.top ?? 0,
            left: geometry?.left ?? 0,
            width: geometry?.width ?? 300,
            maxHeight: geometry?.maxHeight ?? 360,
            zIndex: PANEL_Z_INDEX,
            visibility: geometry ? "visible" : "hidden",
          }}
          role="listbox"
        >
          {panelHint ? (
            <p className="mb-2 text-[11px] leading-5 text-text-secondary">
              {panelHint}
            </p>
          ) : null}

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
              aria-hidden
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.currentTarget?.value ?? "")}
              placeholder={searchPlaceholder}
              className="h-10 w-full rounded-xl border border-border bg-background py-1 pe-10 ps-3 text-sm"
              autoFocus
            />
          </div>

          <ul className="mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain">
            {listItems.map((employee) => {
              const selected = row.evaluatorEmployeeId === employee.id;
              const isCeo = companyAdminIds.has(employee.id);
              return (
                <li key={employee.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => pick(employee)}
                    className={`w-full rounded-lg px-2.5 py-2.5 text-right text-xs leading-5 transition ${
                      selected
                        ? "bg-primary-light/30 font-semibold text-primary"
                        : "text-text-primary hover:bg-background"
                    }`}
                  >
                    {isCeo ? (
                      <span className="mb-0.5 block text-[10px] font-bold text-warning">
                        مدیرعامل
                      </span>
                    ) : null}
                    <span className="block truncate">
                      {employeeEvaluatorOptionLabel(
                        employee,
                        employeeLabel(employee),
                        companyAdminIds,
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
            {remoteQuery.isLoading ? (
              <li className="px-2 py-2 text-xs text-text-secondary">
                در حال جست‌وجو…
              </li>
            ) : null}
            {remoteQuery.isError ? (
              <li className="px-2 py-2 text-xs text-danger">
                خطا در دریافت فهرست ارزیابان مجاز.
              </li>
            ) : null}
            {!remoteQuery.isLoading && listItems.length === 0 ? (
              <li className="px-2 py-3 text-center text-xs text-text-secondary">
                ارزیاب مجاز مطابق ساختار یافت نشد.
              </li>
            ) : null}
          </ul>
          {totalPages > 1 ? (
            <PaginationControls
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              disabled={remoteQuery.isFetching}
              className="mt-2 border-t border-border pt-2"
            />
          ) : null}
        </div>,
        document.body,
      )
    : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (open) {
            setOpen(false);
            setGeometry(null);
            return;
          }
          setOpen(true);
        }}
        className="flex min-h-10 w-full min-w-0 items-center justify-between gap-2 border-y border-dashed border-border/60 bg-transparent px-1 py-2 text-right outline-none transition hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15"
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="min-w-0 truncate text-xs font-semibold text-text-primary">
          {displayName}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-text-secondary transition ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {panel}
    </>
  );
}

type EvaluationEvaluatorPickerProps = {
  companyId: string;
  relationship:
    | "TOP_DOWN"
    | "BOTTOM_UP"
    | "PEER"
    | "INTERNAL_CUSTOMER"
    | "EXTERNAL_CUSTOMER";
  startDate: string;
  row: RowLike;
  scopeEmployees: EvaluationEmployee[];
  departments: EvaluationDepartment[];
  departmentIds: string[];
  companyAdmins: EvaluationEmployee[];
  employeeLabel: (employee: EvaluationEmployee) => string;
  onSelect: (evaluatorId: string, evaluatorName: string) => void;
  topDownAllEvaluatedByUnitManager?: boolean;
  evaluateeIsUnitManager?: boolean;
};

export function EvaluationEvaluatorPicker({
  companyId,
  relationship,
  startDate,
  row,
  scopeEmployees,
  departmentIds,
  companyAdmins,
  employeeLabel,
  onSelect,
  topDownAllEvaluatedByUnitManager = false,
  evaluateeIsUnitManager = false,
}: EvaluationEvaluatorPickerProps) {
  const companyAdminIds = useMemo(
    () => new Set(companyAdmins.map((admin) => admin.id)),
    [companyAdmins],
  );

  const searchPlaceholder =
    relationship === "TOP_DOWN" && topDownAllEvaluatedByUnitManager
      ? evaluateeIsUnitManager
        ? "مافوق مجاز یا مدیرعامل…"
        : "مدیر واحد یا مدیرعامل…"
      : relationship === "TOP_DOWN"
        ? "جست‌وجو بین مافوق‌های مجاز…"
        : relationship === "PEER"
          ? "جست‌وجو بین کارکنان فعال سازمان…"
          : relationship === "INTERNAL_CUSTOMER"
            ? "جست‌وجو در واحدهای دیگر (غیر از واحد ارزیابی‌شونده)…"
            : relationship === "EXTERNAL_CUSTOMER"
              ? "جست‌وجو بین کارکنان واحد فروش…"
              : "جست‌وجو در محدودهٔ مجاز…";

  const panelHint =
    relationship === "TOP_DOWN" && topDownAllEvaluatedByUnitManager
      ? evaluateeIsUnitManager
        ? "برای مدیر واحد: مافوق ساختاری مجاز یا مدیرعامل."
        : "در این حالت فقط مدیر همان واحد یا مدیرعامل قابل انتخاب است."
      : relationship === "TOP_DOWN"
        ? "فقط افراد بالاتر از ارزیابی‌شونده در ساختار (و مدیرعامل در صورت مجاز) نمایش داده می‌شوند."
        : relationship === "BOTTOM_UP"
          ? evaluateeIsUnitManager
            ? "هم‌واحدی‌ها و در صورت نیاز، افراد زیرواحدهای مجاز قابل انتخاب‌اند."
            : "زیردستان همان واحد در زنجیره گزارش‌دهی؛ اگر زیردست در واحد نیست، افراد واحدهای پایین‌تر ساختار."
          : relationship === "PEER"
            ? "هر کارمند فعال (به‌جز خود فرد) می‌تواند ارزیاب همکار باشد."
            : relationship === "INTERNAL_CUSTOMER"
              ? "ارزیاب باید از واحد سازمانی دیگری نسبت به ارزیابی‌شونده باشد."
              : relationship === "EXTERNAL_CUSTOMER"
                ? "ارزیاب نقش مشتری خارجی را کارمند فعالِ واحد فروش دارد."
                : "فقط افراد مجاز برای این ارزیابی‌شونده نمایش داده می‌شوند.";

  const triggerDisplayName = resolveEmployeePersonName(
    row.evaluatorEmployeeId,
    row.evaluatorName,
    [scopeEmployees, companyAdmins],
  );

  return (
    <EvaluatorSearchDropdown
      row={row}
      scopeEmployees={scopeEmployees}
      companyAdmins={companyAdmins}
      companyAdminIds={companyAdminIds}
      employeeLabel={employeeLabel}
      onSelect={onSelect}
      companyId={companyId}
      relationship={relationship}
      startDate={startDate}
      departmentIds={departmentIds}
      topDownAllEvaluatedByUnitManager={topDownAllEvaluatedByUnitManager}
      searchPlaceholder={searchPlaceholder}
      panelHint={panelHint}
      triggerDisplayName={triggerDisplayName}
    />
  );
}