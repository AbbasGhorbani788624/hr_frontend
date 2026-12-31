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
import { api } from "../../lib/api";
import { Input } from "../ui/Input";
import { PaginationControls } from "../ui/PaginationControls";

type DepartmentOption = { id: string; name: string };

type PanelGeometry = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

const PANEL_Z_INDEX = 9999;

function computePanelGeometry(trigger: HTMLElement, panelHeight: number): PanelGeometry {
  const rect = trigger.getBoundingClientRect();
  const margin = 8;
  const width = Math.max(rect.width, 280);
  let left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
  const maxHeight = Math.min(320, window.innerHeight - margin * 2);
  const effectiveHeight = Math.min(Math.max(panelHeight, 100), maxHeight);
  let top = rect.bottom + 6;
  if (top + effectiveHeight > window.innerHeight - margin) {
    top = rect.top - effectiveHeight - 6;
  }
  top = Math.max(margin, top);
  return { top, left, width, maxHeight };
}

type Props = {
  companyId: string;
  value: string;
  onChange: (departmentId: string, departmentName?: string) => void;
  excludeIds?: Set<string>;
  selectedLabel?: string;
  disabled?: boolean;
  className?: string;
  /** متن گزینهٔ خالی در لیست و روی دکمه وقتی چیزی انتخاب نشده */
  emptyLabel?: string;
  /** در پیش‌نویس: فقط واحدهای snapshot (بدون API ساختار عملیاتی). */
  draftDepartmentOptions?: DepartmentOption[];
};

export function SearchableDepartmentParentSelect({
  companyId,
  value,
  onChange,
  excludeIds,
  selectedLabel,
  disabled,
  className,
  emptyLabel = "ریشه (بدون والد)",
  draftDepartmentOptions,
}: Props) {
  const useDraftOptions = draftDepartmentOptions !== undefined;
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
    if (open) {
      setPage(1);
    }
  }, [debouncedSearch, open]);

  const query = useQuery({
    queryKey: [
      "company",
      companyId,
      "department-parent-search",
      debouncedSearch,
      page,
    ],
    enabled: Boolean(companyId) && open && !useDraftOptions,
    queryFn: async () => {
      const { data } = await api.get<{
        success: true;
        data: {
          items: DepartmentOption[];
          meta: { totalPages: number };
        };
      }>(`/companies/${encodeURIComponent(companyId)}/departments`, {
        params: {
          page,
          pageSize: 50,
          status: "ACTIVE",
          search: debouncedSearch || undefined,
        },
      });
      return data.data;
    },
  });

  const draftFiltered = useMemo(() => {
    if (!useDraftOptions) {
      return null;
    }
    const q = debouncedSearch.toLowerCase();
    let rows = draftDepartmentOptions!.filter((dept) => !excludeIds?.has(dept.id));
    if (q) {
      rows = rows.filter((dept) => dept.name.toLowerCase().includes(q));
    }
    return rows;
  }, [useDraftOptions, draftDepartmentOptions, excludeIds, debouncedSearch]);

  const draftPageSize = 50;
  const draftTotalPages = draftFiltered
    ? Math.max(1, Math.ceil(draftFiltered.length / draftPageSize))
    : 1;
  const draftPageItems = draftFiltered
    ? draftFiltered.slice((page - 1) * draftPageSize, page * draftPageSize)
    : [];

  const options = useMemo(() => {
    const items = useDraftOptions
      ? draftPageItems
      : (query.data?.items ?? []).filter((dept) => !excludeIds?.has(dept.id));
    if (value && selectedLabel && !items.some((item) => item.id === value)) {
      return [{ id: value, name: selectedLabel }, ...items];
    }
    return items;
  }, [
    useDraftOptions,
    draftPageItems,
    query.data,
    excludeIds,
    value,
    selectedLabel,
  ]);

  const totalPages = useDraftOptions ? draftTotalPages : query.data?.meta.totalPages ?? 1;

  const reposition = () => {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }
    setGeometry(
      computePanelGeometry(
        trigger,
        panelRef.current?.offsetHeight ?? 220,
      ),
    );
  };

  useLayoutEffect(() => {
    if (open) {
      reposition();
    }
  }, [open, options.length, query.isFetching]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onReflow = () => reposition();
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

  const triggerLabel = value
    ? selectedLabel || "واحد انتخاب‌شده"
    : emptyLabel;

  const triggerClassName =
    "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-border bg-input px-3 text-right text-sm text-text-primary disabled:opacity-50";

  const panel = open
    ? createPortal(
        <div
          ref={panelRef}
          className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface p-3 shadow-md"
          style={{
            position: "fixed",
            top: geometry?.top ?? 0,
            left: geometry?.left ?? 0,
            width: geometry?.width ?? 280,
            maxHeight: geometry?.maxHeight ?? 320,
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
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو نام یا کد واحد…"
              className="h-10 w-full rounded-xl border border-border bg-input py-1 pe-10 ps-3 text-sm"
              autoFocus
            />
          </div>
          <ul className="mt-2 max-h-52 space-y-0.5 overflow-y-auto">
            <li>
              <button
                type="button"
                className={`w-full rounded-lg px-2.5 py-2 text-right text-sm ${
                  !value
                    ? "bg-surface-selected font-semibold text-primary"
                    : "hover:bg-surface-hover"
                }`}
                onClick={() => {
                  onChange("", undefined);
                  setOpen(false);
                  setSearch("");
                }}
              >
                {emptyLabel}
              </button>
            </li>
            {options.map((dept) => (
              <li key={dept.id}>
                <button
                  type="button"
                  className={`w-full rounded-lg px-2.5 py-2 text-right text-sm ${
                    value === dept.id
                      ? "bg-surface-selected font-semibold text-primary"
                      : "hover:bg-surface-hover"
                  }`}
                  onClick={() => {
                    onChange(dept.id, dept.name);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  {dept.name}
                </button>
              </li>
            ))}
            {!useDraftOptions && query.isLoading ? (
              <li className="px-2 py-2 text-xs text-text-secondary">
                در حال بارگذاری…
              </li>
            ) : null}
          </ul>
          {totalPages > 1 ? (
            <PaginationControls
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
              disabled={query.isFetching}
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
          setOpen((current) => !current);
        }}
        className={
          className ? `${triggerClassName} ${className}` : `mt-2 ${triggerClassName}`
        }
      >
        <span className="min-w-0 flex-1 truncate text-right">{triggerLabel}</span>
        <ChevronDown className="size-4 shrink-0 text-text-secondary" aria-hidden />
      </button>
      {panel}
    </>
  );
}