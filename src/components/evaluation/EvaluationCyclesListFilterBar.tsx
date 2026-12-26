import { useMemo } from "react";
import { X } from "lucide-react";
import { DebouncedSearchField } from "../../hooks/useDebouncedSearch";
import { Button } from "../ui/Button";
export type EvaluationCycleStatusFilter = "" | "ACTIVE" | "COMPLETED";

const statusOptions: { id: EvaluationCycleStatusFilter; label: string }[] = [
  { id: "", label: "همه" },
  { id: "ACTIVE", label: "فعال" },
  { id: "COMPLETED", label: "پایان‌یافته" },
];

const statusChipLabels: Record<Exclude<EvaluationCycleStatusFilter, "">, string> =
  {
    ACTIVE: "وضعیت: فعال",
    COMPLETED: "وضعیت: پایان‌یافته",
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
  isRefreshing?: boolean;
};

export function EvaluationCyclesListFilterBar({
  searchDraft,
  onSearchDraftChange,
  statusFilter,
  onStatusFilterChange,
  onClearAll,
  isRefreshing,
}: EvaluationCyclesListFilterBarProps) {
  const hasActiveFilters = useMemo(
    () => Boolean(searchDraft.trim()) || Boolean(statusFilter),
    [searchDraft, statusFilter],
  );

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
  }, [searchDraft, statusFilter, onSearchDraftChange, onStatusFilterChange]);

  return (
    <section
      aria-label="جستجو و فیلتر دوره‌های مدیریت عملکرد"
      className="space-y-2"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:gap-4">
        <DebouncedSearchField
          label="جست‌وجوی دوره"
          value={searchDraft}
          onChange={onSearchDraftChange}
          placeholder="نام، هدف یا کد دوره (مثلاً PMO-0001)…"
          maxLength={120}
          wrapperClassName="min-w-0 w-full lg:max-w-md lg:flex-1"
          inputClassName="h-10 w-full rounded-xl border border-border bg-background py-2 pe-10 ps-3 text-sm text-text-primary placeholder:text-text-secondary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
        />

        <div className="min-w-0 lg:shrink-0">
          <p className="mb-1.5 text-xs font-semibold text-text-secondary">
            وضعیت دوره
          </p>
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
                  className={`min-h-9 min-w-[4.5rem] flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:flex-none sm:px-3 ${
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
      </div>

      <p className="sr-only">
        جست‌وجو در نام، هدف و کد دوره؛ فیلتر وضعیت بین فعال و پایان‌یافته است.
        با انتخاب «همه» تمام دوره‌ها نمایش داده می‌شوند.
      </p>

      {hasActiveFilters ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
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
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {isRefreshing ? (
              <span className="text-[11px] text-text-secondary" role="status">
                در حال به‌روزرسانی…
              </span>
            ) : null}
            <Button
              type="button"
              onClick={onClearAll}
              className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-text-secondary hover:border-danger/40 hover:text-danger"
            >
              پاک کردن فیلترها
            </Button>
          </div>
        </div>
      ) : isRefreshing ? (
        <p className="text-[11px] text-text-secondary" role="status">
          در حال به‌روزرسانی فهرست دوره‌ها…
        </p>
      ) : null}
    </section>
  );
}