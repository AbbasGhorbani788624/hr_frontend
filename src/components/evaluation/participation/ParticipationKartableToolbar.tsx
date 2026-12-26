import { Search, X } from "lucide-react";
import type { ParticipationKartableBucketFilter } from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

const bucketOptions: {
  value: ParticipationKartableBucketFilter;
  label: string;
}[] = [
  { value: "ALL", label: "همه" },
  { value: "ACTION_REQUIRED", label: "کار با من" },
  { value: "WAITING", label: "منتظر دیگران" },
];

export function ParticipationKartableToolbar({
  searchQuery,
  onSearchQueryChange,
  bucketFilter,
  onBucketFilterChange,
  showBucketFilter,
  resultCount,
  totalCount,
}: {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  bucketFilter: ParticipationKartableBucketFilter;
  onBucketFilterChange: (value: ParticipationKartableBucketFilter) => void;
  showBucketFilter: boolean;
  resultCount: number;
  totalCount: number;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-background/40 p-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">جستجو در تخصیص‌ها</span>
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
            aria-hidden
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchQueryChange(event.target.value)}
            placeholder="جستجو: نام طرف مقابل یا دوره…"
            className="h-10 w-full rounded-xl border border-border bg-surface ps-10 pe-9 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          />
          {searchQuery ? (
            <button
              type="button"
              className="absolute end-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-text-secondary hover:bg-background hover:text-text-primary"
              onClick={() => onSearchQueryChange("")}
              aria-label="پاک کردن جستجو"
            >
              <X className="size-4" aria-hidden />
            </button>
          ) : null}
        </label>
        {showBucketFilter ? (
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="فیلتر وضعیت کار"
          >
            {bucketOptions.map((option) => {
              const active = bucketFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onBucketFilterChange(option.value)}
                  className={`h-9 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-primary text-white"
                      : "border border-border bg-surface text-text-secondary hover:text-text-primary"
                  }`}
                  aria-pressed={active}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
      {totalCount > 0 ? (
        <p className="text-xs text-text-secondary">
          {resultCount === totalCount
            ? `${toFarsiNumber(String(resultCount))} مورد`
            : `${toFarsiNumber(String(resultCount))} مورد (از ${toFarsiNumber(String(totalCount))})`}
        </p>
      ) : null}
    </div>
  );
}