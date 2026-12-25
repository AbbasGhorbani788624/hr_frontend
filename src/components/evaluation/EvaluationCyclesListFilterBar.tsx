import { useMemo } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { DebouncedSearchField } from "../../hooks/useDebouncedSearch";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";

/** فقط وضعیت‌های قابل فیلتر در فهرست (پیش‌نویس با «همه» دیده می‌شود). */
export type EvaluationCycleStatusFilter = "" | "ACTIVE" | "COMPLETED";

const statusOptions: { id: EvaluationCycleStatusFilter; label: string }[] = [
  { id: "", label: "همه" },
  { id: "ACTIVE", label: "فعال" },
  { id: "COMPLETED", label: "پایان دوره" },
];

const statusChipLabels: Record<Exclude<EvaluationCycleStatusFilter, "">, string> =
  {
    ACTIVE: "وضعیت: فعال",
    COMPLETED: "وضعیت: پایان دوره",
  };

function RemovableFilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex max-w-[min(100%,18rem)] items-center gap-0.5 rounded-full border border-primary/30 bg-primary/10 py-0.5 pe-0.5 ps-2.5 text-xs font-medium text-text-primary">
      <span className="truncate" title={label}>
        {label}
      </span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`حذف ${label}`}
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-primary/15 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </span>
  );
}

type EvaluationCyclesListFilterBarProps = {
  searchDraft: string;
  onSearchDraftChange: (value: string) => void;
  statusFilter: EvaluationCycleStatusFilter;
  onStatusFilterChange: (value: EvaluationCycleStatusFilter) => void;
  onClearAll: () => void;
  filteredCount?: number;
  isRefreshing?: boolean;
};

export function EvaluationCyclesListFilterBar({
  searchDraft,
  onSearchDraftChange,
  statusFilter,
  onStatusFilterChange,
  onClearAll,
  filteredCount,
  isRefreshing,
}: EvaluationCyclesListFilterBarProps) {
  const hasActiveFilters = useMemo(
    () => Boolean(searchDraft.trim()) || Boolean(statusFilter),
    [searchDraft, statusFilter],
  );

  const activeFilterCount =
    (searchDraft.trim() ? 1 : 0) + (statusFilter ? 1 : 0);

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    const trimmed = searchDraft.trim();
    if (trimmed) {
      chips.push({
        key: "search",
        label: `جستجو: ${trimmed.length > 32 ? `${trimmed.slice(0, 32)}…` : trimmed}`,
        onRemove: () => onSearchDraftChange(""),
      });
    }
    if (statusFilter) {
      chips.push({
        key: "status",
        label: statusChipLabels[statusFilter],
        onRemove: () => onStatusFilterChange(""),
      });
    }
    return chips;
  }, [
    searchDraft,
    statusFilter,
    onSearchDraftChange,
    onStatusFilterChange,
  ]);

  return (
    <section
      aria-label="جستجو و فیلتر دوره‌های مدیریت عملکرد"
      className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      <DebouncedSearchField
        label="جست‌وجوی دوره"
        value={searchDraft}
        onChange={onSearchDraftChange}
        placeholder="نام، هدف یا کد دوره (مثلاً PMO-0001)…"
        maxLength={120}
        wrapperClassName="min-w-0 w-full"
        inputClassName="h-11 w-full rounded-xl border border-border bg-background py-2 pr-10 pl-3 text-sm text-text-primary placeholder:text-text-secondary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
      <p className="sr-only">
        جست‌وجو در نام، هدف و کد دوره؛ فیلتر وضعیت فقط بین فعال و پایان دوره است.
        دوره‌های پیش‌نویس با انتخاب «همه» نمایش داده می‌شوند.
      </p>

      <div className="rounded-xl border border-border/80 bg-background/60 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <SlidersHorizontal
            className="size-4 shrink-0 text-text-secondary"
            aria-hidden="true"
          />
          <span className="text-xs font-semibold text-text-primary">
            وضعیت دوره
          </span>
          {hasActiveFilters ? (
            <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">
              {toFarsiNumber(String(activeFilterCount))} فیلتر
            </span>
          ) : (
            <span className="text-[11px] text-text-secondary">
              همه وضعیت‌ها از جمله پیش‌نویس
            </span>
          )}
        </div>

        <div
          className="flex flex-wrap gap-1 rounded-xl border border-border bg-background p-1"
          role="group"
          aria-label="فیلتر وضعیت دوره"
        >
          {statusOptions.map((chip) => {
            const active = statusFilter === chip.id;
            const isNeutralAll = chip.id === "";
            return (
              <button
                key={chip.id || "all"}
                type="button"
                onClick={() => onStatusFilterChange(chip.id)}
                className={`min-h-9 flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:flex-none sm:px-4 ${
                  active
                    ? isNeutralAll
                      ? "bg-surface text-text-primary shadow-sm ring-1 ring-border"
                      : "bg-primary text-white shadow-sm"
                    : "text-text-secondary hover:bg-surface/90"
                }`}
                aria-pressed={active}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div
            className="flex min-w-0 flex-1 flex-wrap gap-2"
            role="list"
            aria-label="فیلترهای فعال"
          >
            {activeChips.map((chip) => (
              <span key={chip.key} role="listitem">
                <RemovableFilterChip
                  label={chip.label}
                  onRemove={chip.onRemove}
                />
              </span>
            ))}
          </div>
          <Button
            type="button"
            onClick={onClearAll}
            className="h-9 shrink-0 self-start rounded-xl border border-border bg-background px-3 text-xs font-semibold text-text-secondary hover:border-danger/40 hover:text-danger"
          >
            پاک کردن همه
          </Button>
        </div>
      ) : null}

      <p
        className="border-t border-border/60 pt-3 text-xs text-text-secondary"
        role="status"
        aria-live="polite"
      >
        {isRefreshing ? (
          "در حال به‌روزرسانی فهرست دوره‌ها…"
        ) : filteredCount != null ? (
          hasActiveFilters ? (
            <>
              <span className="font-semibold text-text-primary">
                {toFarsiNumber(String(filteredCount))} دوره
              </span>{" "}
              با این جستجو و فیلتر
            </>
          ) : (
            <>
              {toFarsiNumber(String(filteredCount))} دوره در فهرست
            </>
          )
        ) : null}
      </p>
    </section>
  );
}