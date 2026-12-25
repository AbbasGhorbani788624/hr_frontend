import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Search } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Input } from "../components/ui/Input";
import { PaginationControls } from "../components/ui/PaginationControls";
import {
  listEvaluationEmployees,
  type EvaluationEmployee,
} from "./api";
import { resolveEmployeePersonName } from "./employeeDisplayName";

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

type Props = {
  companyId: string;
  value: string;
  displayName?: string;
  onSelect: (employeeId: string, employeeName: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  workDepartmentScope?: string | string[];
  disabledEmployeeIds?: Set<string>;
  employeeLabel: (employee: EvaluationEmployee) => string;
  className?: string;
};

export function EvaluationEmployeeSearchPicker({
  companyId,
  value,
  displayName,
  onSelect,
  placeholder = "انتخاب کارمند",
  searchPlaceholder = "نام یا کد کارمندی…",
  disabled,
  workDepartmentScope,
  disabledEmployeeIds,
  employeeLabel,
  className,
}: Props) {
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
  }, [debouncedSearch, open, workDepartmentScope]);

  const remoteQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "employee-search-picker",
      debouncedSearch,
      page,
      workDepartmentScope,
    ],
    enabled: Boolean(companyId) && open,
    staleTime: 20_000,
    queryFn: () =>
      listEvaluationEmployees(
        companyId,
        page,
        debouncedSearch,
        workDepartmentScope,
      ),
  });

  const listItems = useMemo(() => {
    const items = (remoteQuery.data?.data ?? []).filter(
      (employee) =>
        employee.employmentStatus === "ACTIVE" &&
        !disabledEmployeeIds?.has(employee.id),
    );
    if (value && !items.some((item) => item.id === value) && displayName) {
      return [
        {
          id: value,
          employeeCode: null,
          employmentStatus: "ACTIVE" as const,
          person: { firstName: displayName, lastName: "" },
          orgContext: null,
        },
        ...items,
      ];
    }
    return items;
  }, [
    remoteQuery.data,
    value,
    displayName,
    disabledEmployeeIds,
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
  }, [open, listItems.length, search, remoteQuery.isFetching]);

  const pick = (employee: EvaluationEmployee) => {
    onSelect(employee.id, employeeLabel(employee));
    setOpen(false);
    setSearch("");
    setGeometry(null);
  };

  const triggerText =
    resolveEmployeePersonName(value, displayName ?? "", []).trim() ||
    placeholder;

  const triggerClassName =
    "flex min-h-10 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-right outline-none transition hover:border-primary/40 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:opacity-50";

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
              const selected = value === employee.id;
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
                    <span className="block truncate">
                      {employeeLabel(employee)}
                      {employee.orgContext?.workDepartmentName
                        ? ` · ${employee.orgContext.workDepartmentName}`
                        : ""}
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
                خطا در دریافت فهرست کارکنان.
              </li>
            ) : null}
            {!remoteQuery.isLoading && listItems.length === 0 ? (
              <li className="px-2 py-3 text-center text-xs text-text-secondary">
                نتیجه‌ای یافت نشد.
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
        disabled={disabled}
        onClick={() => {
          if (disabled) {
            return;
          }
          if (open) {
            setOpen(false);
            setGeometry(null);
            return;
          }
          setOpen(true);
        }}
        className={
          className ? `${triggerClassName} ${className}` : triggerClassName
        }
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="min-w-0 truncate text-xs font-semibold text-text-primary">
          {triggerText}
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