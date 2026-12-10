import { LoaderCircle, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "../ui/Button";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionIconButtonClassName,
  rowActionIconButtonDangerClassName,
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
}: Props) {
  const noSearchHit =
    !loading &&
    lines.length === 0 &&
    totalBeforeSearch > 0 &&
    search.trim().length > 0;

  return (
    <section
      className="space-y-4"
      aria-labelledby="competency-expectations-list-title"
    >
      <h3
        id="competency-expectations-list-title"
        className="text-base font-bold text-text-primary"
      >
        شایستگی‌های تعریف‌شده توسط مدیر
      </h3>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="جستجو در نام شایستگی…"
          className="h-10 flex-1 rounded-lg border border-border bg-background px-3 text-sm"
        />
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm sm:min-w-[11rem]"
          aria-label="فیلتر وضعیت"
        >
          {adminExpectationStatusFilterOptions.map((o) => (
            <option key={o.value || "all"} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      {errorMessage ? (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-6 text-center text-sm text-danger">
          {errorMessage}
        </div>
      ) : null}

      {loading ? (
        <div className="flex justify-center py-16">
          <LoaderCircle className="size-6 animate-spin text-primary" />
        </div>
      ) : null}

      {!loading && noSearchHit ? (
        <div className="rounded-lg border border-dashed border-border py-12 text-center text-sm text-text-secondary">
          نتیجه‌ای برای جستجو یافت نشد.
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
                    className="border-b border-border/50 last:border-0"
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
                        <span className="inline-flex gap-1">
                          <button
                            type="button"
                            className={rowActionIconButtonClassName}
                            aria-label="ویرایش"
                            title="ویرایش"
                            onClick={() => onEdit(row.line.competencyId)}
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            className={rowActionIconButtonDangerClassName}
                            aria-label="حذف"
                            title="حذف"
                            onClick={() => onRemove(row.line.competencyId)}
                          >
                            <Trash2 className="size-4" />
                          </button>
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

      {showAddButton ? (
        <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end">
          <Button
            type="button"
            onClick={onCreate}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm text-white sm:w-auto"
          >
            <Plus className="size-4" />
            {ADD_COMPETENCY_EXPECTATION_LABEL}
          </Button>
        </div>
      ) : null}
    </section>
  );
}