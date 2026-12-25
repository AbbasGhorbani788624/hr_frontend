import { useMemo } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { useCompany } from "../../company/CompanyContext";
import { DebouncedSearchField } from "../../hooks/useDebouncedSearch";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";
import { SearchableCompanyCatalogSelect } from "../filters/SearchableCompanyCatalogSelect";
import { SearchableDepartmentParentSelect } from "../organization/SearchableDepartmentParentSelect";

export type EmploymentStatusFilter = "" | "ACTIVE" | "ON_LEAVE" | "TERMINATED";

const statusChipOptions = [
  { id: "" as const, label: "همه" },
  { id: "ACTIVE" as const, label: "فعال" },
  { id: "ON_LEAVE" as const, label: "در مرخصی" },
  { id: "TERMINATED" as const, label: "خاتمه همکاری" },
];

const employmentStatusLabels: Record<Exclude<EmploymentStatusFilter, "">, string> =
  {
    ACTIVE: "وضعیت: فعال",
    ON_LEAVE: "وضعیت: در مرخصی",
    TERMINATED: "وضعیت: خاتمه همکاری",
  };

export type PeopleListFilters = {
  search: string;
  employmentStatus: EmploymentStatusFilter;
  workDepartmentId: string;
  positionId: string;
  jobId: string;
};

type PeopleListFilterBarProps = {
  companyName: string;
  searchDraft: string;
  onSearchDraftChange: (value: string) => void;
  employmentStatus: EmploymentStatusFilter;
  onEmploymentStatusChange: (value: EmploymentStatusFilter) => void;
  workDepartmentId: string;
  onWorkDepartmentIdChange: (id: string) => void;
  workDepartmentLabel: string;
  onWorkDepartmentLabelChange: (label: string) => void;
  positionId: string;
  onPositionIdChange: (id: string) => void;
  positionLabel: string;
  onPositionLabelChange: (label: string) => void;
  jobId: string;
  onJobIdChange: (id: string) => void;
  jobLabel: string;
  onJobLabelChange: (label: string) => void;
  onClearAll: () => void;
  listCount?: number;
  totalCount?: number;
  isRefreshing?: boolean;
};

function RemovableFilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex max-w-[min(100%,16rem)] items-center gap-0.5 rounded-full border border-primary/30 bg-primary/10 py-0.5 pe-0.5 ps-2.5 text-xs font-medium text-text-primary">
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

export function PeopleListFilterBar({
  companyName,
  searchDraft,
  onSearchDraftChange,
  employmentStatus,
  onEmploymentStatusChange,
  workDepartmentId,
  onWorkDepartmentIdChange,
  workDepartmentLabel,
  onWorkDepartmentLabelChange,
  positionId,
  onPositionIdChange,
  positionLabel,
  onPositionLabelChange,
  jobId,
  onJobIdChange,
  jobLabel,
  onJobLabelChange,
  onClearAll,
  listCount,
  totalCount,
  isRefreshing,
}: PeopleListFilterBarProps) {
  const { companyId } = useCompany();

  const hasActiveFilters = useMemo(
    () =>
      Boolean(searchDraft.trim()) ||
      Boolean(employmentStatus) ||
      Boolean(workDepartmentId) ||
      Boolean(positionId) ||
      Boolean(jobId),
    [
      searchDraft,
      employmentStatus,
      workDepartmentId,
      positionId,
      jobId,
    ],
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (searchDraft.trim()) count += 1;
    if (employmentStatus) count += 1;
    if (workDepartmentId) count += 1;
    if (positionId) count += 1;
    if (jobId) count += 1;
    return count;
  }, [
    searchDraft,
    employmentStatus,
    workDepartmentId,
    positionId,
    jobId,
  ]);

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];
    const trimmed = searchDraft.trim();
    if (trimmed) {
      chips.push({
        key: "search",
        label: `جستجو: ${trimmed.length > 28 ? `${trimmed.slice(0, 28)}…` : trimmed}`,
        onRemove: () => onSearchDraftChange(""),
      });
    }
    if (employmentStatus) {
      chips.push({
        key: "status",
        label: employmentStatusLabels[employmentStatus],
        onRemove: () => onEmploymentStatusChange(""),
      });
    }
    if (workDepartmentId) {
      chips.push({
        key: "dept",
        label: `واحد: ${workDepartmentLabel || "انتخاب‌شده"}`,
        onRemove: () => {
          onWorkDepartmentIdChange("");
          onWorkDepartmentLabelChange("");
        },
      });
    }
    if (positionId) {
      chips.push({
        key: "position",
        label: `پست: ${positionLabel || "انتخاب‌شده"}`,
        onRemove: () => {
          onPositionIdChange("");
          onPositionLabelChange("");
        },
      });
    }
    if (jobId) {
      chips.push({
        key: "job",
        label: `شغل: ${jobLabel || "انتخاب‌شده"}`,
        onRemove: () => {
          onJobIdChange("");
          onJobLabelChange("");
        },
      });
    }
    return chips;
  }, [
    searchDraft,
    employmentStatus,
    workDepartmentId,
    workDepartmentLabel,
    positionId,
    positionLabel,
    jobId,
    jobLabel,
    onSearchDraftChange,
    onEmploymentStatusChange,
    onWorkDepartmentIdChange,
    onWorkDepartmentLabelChange,
    onPositionIdChange,
    onPositionLabelChange,
    onJobIdChange,
    onJobLabelChange,
  ]);

  return (
    <section
      aria-label="جستجو و فیلتر کارکنان"
      className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-secondary">فهرست کارکنان</p>
          <h2 className="truncate text-base font-bold text-text-primary sm:text-lg">
            {companyName}
          </h2>
        </div>
        {totalCount != null ? (
          <span
            className="shrink-0 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-text-secondary"
            aria-live="polite"
          >
            {toFarsiNumber(String(totalCount))} نفر در سیستم
          </span>
        ) : null}
      </div>

      <DebouncedSearchField
        label="جست‌وجوی کارمند"
        value={searchDraft}
        onChange={onSearchDraftChange}
        placeholder="نام، کد پرسنلی، نام کاربری یا ایمیل…"
        maxLength={100}
        wrapperClassName="min-w-0 w-full"
        inputClassName="h-11 w-full rounded-xl border border-border bg-background py-2 pr-10 pl-3 text-sm text-text-primary placeholder:text-text-secondary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
      />
      <p className="sr-only">
        جست‌وجو در نام، کد پرسنلی، نام کاربری، ایمیل و تلفن؛ همه فیلترها با هم
        ترکیب می‌شوند.
      </p>

      <div className="rounded-xl border border-border/80 bg-background/60 p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <SlidersHorizontal
            className="size-4 shrink-0 text-text-secondary"
            aria-hidden="true"
          />
          <span className="text-xs font-semibold text-text-primary">
            محدودسازی فهرست
          </span>
          {hasActiveFilters ? (
            <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-primary">
              {toFarsiNumber(String(activeFilterCount))} فیلتر
            </span>
          ) : (
            <span className="text-[11px] text-text-secondary">
              بدون فیلتر — همهٔ اعضا
            </span>
          )}
        </div>

        <div
          className="flex flex-wrap gap-1 rounded-xl border border-border bg-background p-1"
          role="group"
          aria-label="وضعیت استخدام"
        >
          {statusChipOptions.map((chip) => {
            const active = employmentStatus === chip.id;
            const isNeutralAll = chip.id === "";
            return (
              <button
                key={chip.id || "all"}
                type="button"
                onClick={() => onEmploymentStatusChange(chip.id)}
                className={`min-h-9 flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:flex-none sm:px-3 ${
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

        {companyId ? (
          <div className="mt-3 grid gap-3 border-t border-border/60 pt-3 sm:grid-cols-3">
            <label className="block text-xs font-semibold text-text-secondary">
              واحد کاری
              <div className="mt-1">
                <SearchableDepartmentParentSelect
                  companyId={companyId}
                  value={workDepartmentId}
                  emptyLabel="همه واحدهای کاری"
                  selectedLabel={workDepartmentLabel}
                  onChange={(id, name) => {
                    onWorkDepartmentIdChange(id);
                    onWorkDepartmentLabelChange(name ?? "");
                  }}
                />
              </div>
            </label>
            <label className="block text-xs font-semibold text-text-secondary">
              پست سازمانی
              <div className="mt-1">
                <SearchableCompanyCatalogSelect
                  kind="position"
                  value={positionId}
                  selectedLabel={positionLabel}
                  onChange={(id, label) => {
                    onPositionIdChange(id);
                    onPositionLabelChange(label ?? "");
                  }}
                />
              </div>
            </label>
            <label className="block text-xs font-semibold text-text-secondary">
              شغل
              <div className="mt-1">
                <SearchableCompanyCatalogSelect
                  kind="job"
                  value={jobId}
                  selectedLabel={jobLabel}
                  onChange={(id, label) => {
                    onJobIdChange(id);
                    onJobLabelChange(label ?? "");
                  }}
                />
              </div>
            </label>
          </div>
        ) : null}
      </div>

      {hasActiveFilters ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div
            className="flex min-w-0 flex-1 flex-wrap gap-2"
            role="list"
            aria-label="فیلترهای فعال"
          >
            {activeFilterChips.map((chip) => (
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

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-text-secondary">
        <p role="status" aria-live="polite" className="leading-5">
          {isRefreshing ? (
            <span className="text-text-secondary">در حال به‌روزرسانی فهرست…</span>
          ) : listCount != null && totalCount != null ? (
            hasActiveFilters ? (
              <>
                <span className="font-semibold text-text-primary">
                  {toFarsiNumber(String(listCount))} نتیجه
                </span>
                {" · "}
                از {toFarsiNumber(String(totalCount))} کارمند (فیلترشده)
              </>
            ) : (
              <>
                نمایش {toFarsiNumber(String(listCount))} از{" "}
                {toFarsiNumber(String(totalCount))} در این صفحه
              </>
            )
          ) : totalCount != null ? (
            <>{toFarsiNumber(String(totalCount))} کارمند</>
          ) : null}
        </p>
      </div>
    </section>
  );
}