import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Eye, LoaderCircle, Pencil, Plus } from "lucide-react";
import { Button } from "../ui/Button";
import { formatPersianDateRange } from "../../utils/persianDate";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionIconButtonClassName,
} from "../ui/tableStyles";
import { adminGoalStatusFilterOptions, goalStatusLabel } from "./labels";
import type { GoalDefinition } from "./types";

export const ADD_PERFORMANCE_GOAL_LABEL = "افزودن هدف عملکردی";

type PerformanceGoalsGoalsListProps = {
  search: string;
  statusFilter: string;
  onSearchChange: (q: string) => void;
  onStatusFilterChange: (s: string) => void;
  loading: boolean;
  errorMessage?: string | null;
  goals: GoalDefinition[];
  showAddButton: boolean;
  canManageRows: boolean;
  onViewGoal: (id: string) => void;
  onEditGoal: (id: string) => void;
  onCreateGoal: () => void;
  emptyStateHint?: string;
  listTitle?: string;
};

export function PerformanceGoalsGoalsList({
  search,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  loading,
  errorMessage,
  goals,
  showAddButton,
  canManageRows,
  onViewGoal,
  onEditGoal,
  onCreateGoal,
  emptyStateHint,
  listTitle,
}: PerformanceGoalsGoalsListProps) {
  return (
    <section
      className="space-y-4"
      aria-labelledby="performance-goals-list-title"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3
          id="performance-goals-list-title"
          className="text-base font-bold text-text-primary"
        >
          {listTitle ?? "اهداف عملکردی تعریف‌شده"}
        </h3>
        {showAddButton && !loading && goals.length > 0 ? (
          <Button
            type="button"
            onClick={onCreateGoal}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm text-white sm:w-auto"
          >
            <Plus className="size-4" />
            {ADD_PERFORMANCE_GOAL_LABEL}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="جستجو در عنوان یا KPI…"
          className="h-10 flex-1 rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30"
        />
        <Select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="h-10 rounded-lg border border-border bg-background px-3 text-sm sm:min-w-[11rem]"
        >
          {adminGoalStatusFilterOptions.map((option) => (
            <option key={option.value || "all"} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>

      {errorMessage ? (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {errorMessage}
        </p>
      ) : null}

      {loading ? (
        <div
          className="flex justify-center py-12"
          role="status"
          aria-live="polite"
        >
          <LoaderCircle className="size-6 animate-spin text-primary" />
          <span className="sr-only">در حال بارگذاری اهداف…</span>
        </div>
      ) : goals.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-12">
          <p className="max-w-md text-center text-sm text-text-secondary">
            {emptyStateHint ??
              (search.trim() || statusFilter
                ? "هدفی با این فیلترها یافت نشد."
                : "هنوز هدفی ثبت نشده است.")}
          </p>
          {showAddButton ? (
            <Button
              type="button"
              onClick={onCreateGoal}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 text-sm text-primary"
            >
              <Plus className="size-4" />
              {ADD_PERFORMANCE_GOAL_LABEL}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="data-table-viewport rounded-lg border border-border">
          <div className="min-w-full">
            <table className={dataTableClassName}>
              <thead>
                <tr className="border-b border-border bg-background/60 text-text-secondary">
                  <th className={dataTableHeadCellClassName}>عنوان</th>
                  <th className={dataTableHeadCellClassName}>KPI</th>
                  <th className={dataTableHeadCellClassName}>مقدار هدف</th>
                  <th className={dataTableHeadCellClassName}>بازه</th>
                  <th className={dataTableHeadCellClassName}>وزن ٪</th>
                  <th className={dataTableHeadCellClassName}>وضعیت</th>
                  {canManageRows ? (
                    <th className={dataTableHeadCellClassName}>عملیات</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {goals.map((goal) => (
                  <tr
                    key={goal.id}
                    className="border-b border-border/50 transition-colors last:border-0 hover:bg-background/40"
                  >
                    <td
                      className={`${dataTableBodyCellClassName} max-w-[12rem] truncate text-right font-medium`}
                      title={goal.title}
                    >
                      {goal.title}
                    </td>
                    <td
                      className={`${dataTableBodyCellClassName} max-w-[8rem] truncate`}
                      title={goal.kpi ?? undefined}
                    >
                      {goal.kpi ?? "—"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {goal.targetValue != null
                        ? toFarsiNumber(String(goal.targetValue))
                        : goal.measurementType === "QUALITATIVE"
                          ? "کیفی"
                          : "—"}
                    </td>
                    <td
                      className={`${dataTableBodyCellClassName} text-xs whitespace-nowrap`}
                    >
                      {goal.validFrom && goal.validTo
                        ? formatPersianDateRange(goal.validFrom, goal.validTo)
                        : "—"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {goal.weight != null
                        ? toFarsiNumber(String(goal.weight))
                        : "—"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <StatusPill status={goal.status} />
                    </td>
                    {canManageRows ? (
                      <td
                        className={`${dataTableBodyCellClassName} table-actions-cell`}
                      >
                        <span className="table-actions inline-flex gap-1">
                          <Button
                            type="button"
                            className={rowActionIconButtonClassName}
                            aria-label="مشاهده"
                            onClick={() => onViewGoal(goal.id)}
                          >
                            <Eye className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            className={rowActionIconButtonClassName}
                            aria-label="ویرایش"
                            onClick={() => onEditGoal(goal.id)}
                          >
                            <Pencil className="size-4" />
                          </Button>
                        </span>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-border bg-background/40 px-3 py-2 text-xs text-text-secondary">
            {toFarsiNumber(String(goals.length))} هدف
          </p>
        </div>
      )}

    </section>
  );
}

function StatusPill({ status }: { status: string }) {
  const isActive = status === "ACTIVE";
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
        isActive
          ? "bg-success/15 text-success"
          : "bg-amber-500/15 text-amber-700 dark:text-amber-400"
      }`}
    >
      {goalStatusLabel[status] ?? status}
    </span>
  );
}