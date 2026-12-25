import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { LoaderCircle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";
import { TableActionButton } from "../ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../ui/tableStyles";
import {
  adminExpectationStatusFilterOptions,
  importanceLabel,
} from "./labels";
import type { EnrichedCompetencyLine } from "./useEnrichedCompetencyLines";

export const ADD_COMPETENCY_EXPECTATION_LABEL = "افزودن شایستگی مدیر";

type Props = {
  search: string;
  statusFilter: string;
  onSearchChange: (q: string) => void;
  onStatusFilterChange: (s: string) => void;
  loading: boolean;
  errorMessage?: string | null;
  lines: EnrichedCompetencyLine[];
  totalBeforeSearch: number;
  onEdit: (competencyId: string) => void;
  onRemove: (competencyId: string) => void;
  onCreate: () => void;
  /** فقط وقتی مالک انتخاب شده و افزودن مجاز است */
  showAddButton: boolean;
  canManageRows: boolean;
  listTitle?: string;
  emptyStateHint?: string;
};

export function CompetencyExpectationsList({
  search,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  loading,
  errorMessage,
  lines,
  totalBeforeSearch,
  onEdit,
  onRemove,
  onCreate,
  showAddButton,
  canManageRows,
  listTitle,
  emptyStateHint,
}: Props) {
  const noSearchHit =
    !loading &&
    lines.length === 0 &&
    totalBeforeSearch > 0 &&
    search.trim().length > 0;

  const activeCount = lines.filter((row) => row.line.status === "ACTIVE").length;

  return (
    <section
      className="space-y-3"
      aria-labelledby="competency-expectations-list-title"
    >
      <div className="flex flex-col gap-3 border-b border-border pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            id="competency-expectations-list-title"
            className="text-sm font-bold text-text-primary"
          >
            {listTitle ?? "شایستگی‌های تعریف‌شده"}
          </h3>
          {!loading ? (
            <span className="inline-flex rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
              {toFarsiNumber(String(activeCount))} فعال
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1 sm:min-w-[12rem]">
            <Search
              className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
              aria-hidden
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="جستجو در نام شایستگی…"
              className="h-9 w-full rounded-lg border border-border bg-background pe-9 ps-3 text-sm"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-3 text-sm sm:min-w-[9.5rem]"
            aria-label="فیلتر وضعیت"
          >
            {adminExpectationStatusFilterOptions.map((o) => (
              <option key={o.value || "all"} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
          {showAddButton && !loading ? (
            <Button
              type="button"
              onClick={onCreate}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-white"
            >
              <Plus className="size-4" />
              {ADD_COMPETENCY_EXPECTATION_LABEL}
            </Button>
          ) : null}
        </div>
      </div>

      {errorMessage ? (
        <p
          className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      {loading ? (
        <div
          className="flex justify-center py-16"
          role="status"
          aria-live="polite"
        >
          <LoaderCircle className="size-6 animate-spin text-primary" />
          <span className="sr-only">در حال بارگذاری شایستگی‌ها…</span>
        </div>
      ) : null}

      {!loading && noSearchHit ? (
        <div className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-text-secondary">
          نتیجه‌ای برای جستجو یافت نشد.
        </div>
      ) : null}

      {!loading &&
      !errorMessage &&
      lines.length === 0 &&
      !noSearchHit ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-12">
          <p className="max-w-md text-center text-sm text-text-secondary">
            {emptyStateHint ??
              (statusFilter
                ? "شایستگی‌ای با این وضعیت یافت نشد."
                : "هنوز شایستگی مدیر برای این مالک ثبت نشده است.")}
          </p>
          {showAddButton ? (
            <Button
              type="button"
              onClick={onCreate}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 text-sm text-primary"
            >
              <Plus className="size-4" />
              {ADD_COMPETENCY_EXPECTATION_LABEL}
            </Button>
          ) : null}
        </div>
      ) : null}

      {!loading && !errorMessage && lines.length > 0 ? (
        <div className="data-table-viewport rounded-lg border border-border">
          <div className="min-w-full">
            <table className={dataTableClassName}>
              <thead>
                <tr className="border-b border-border bg-background/60 text-text-secondary">
                  <th className={dataTableHeadCellClassName}>نام شایستگی</th>
                  <th className={dataTableHeadCellClassName}>سطح مورد انتظار</th>
                  <th className={dataTableHeadCellClassName}>اهمیت</th>
                  <th className={dataTableHeadCellClassName}>توضیحات</th>
                  {canManageRows ? (
                    <th className={dataTableHeadCellClassName}>عملیات</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {lines.map((row) => (
                  <tr
                    key={row.line.id}
                    className="border-b border-border/50 transition-colors last:border-0 hover:bg-background/40"
                  >
                    <td className={`${dataTableBodyCellClassName} text-right`}>
                      {row.competencyName}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {row.levelLabel}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {row.line.importance
                        ? importanceLabel[row.line.importance] ??
                          row.line.importance
                        : "—"}
                    </td>
                    <td
                      className={`${dataTableBodyCellClassName} max-w-[14rem] text-right text-xs`}
                      title={row.line.description ?? undefined}
                    >
                      {row.line.description?.trim()
                        ? row.line.description
                        : "—"}
                    </td>
                    {canManageRows ? (
                      <td className={dataTableBodyCellClassName}>
                        <span className="table-actions inline-flex gap-1">
                          <TableActionButton
                            icon={Pencil}
                            label="ویرایش شایستگی"
                            tone="primary"
                            onClick={() => onEdit(row.line.competencyId)}
                          />
                          <TableActionButton
                            icon={Trash2}
                            label="حذف شایستگی"
                            tone="danger"
                            onClick={() => onRemove(row.line.competencyId)}
                          />
                        </span>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

    </section>
  );
}