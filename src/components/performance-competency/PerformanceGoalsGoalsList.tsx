import { Input } from "../ui/Input";
import { Eye, LoaderCircle, Pencil, Plus, Search } from "lucide-react";
import { useMemo } from "react";
import { Button } from "../ui/Button";
import { PaginationControls } from "../ui/PaginationControls";
import { TableActionButton } from "../ui/TableActionButton";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../ui/tableStyles";
import { goalDefinitionCode } from "./goalFormValidation";
import type { GoalDefinition } from "./types";

export const ADD_PERFORMANCE_GOAL_LABEL = "افزودن هدف عملکردی";

const PAGE_SIZE = 10;

type PerformanceGoalsGoalsListProps = {
  search: string;
  onSearchChange: (q: string) => void;
  page: number;
  onPageChange: (page: number) => void;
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
  onSearchChange,
  page,
  onPageChange,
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
  const totalPages = Math.max(1, Math.ceil(goals.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageGoals = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return goals.slice(start, start + PAGE_SIZE);
  }, [goals, safePage]);

  return (
    <section
      className="space-y-3"
      aria-labelledby="performance-goals-list-title"
    >
      <div className="flex flex-col gap-3 border-b border-border pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            id="performance-goals-list-title"
            className="text-sm font-bold text-text-primary"
          >
            {listTitle ?? "اهداف تعریف‌شده"}
          </h3>
          {!loading ? (
            <span className="inline-flex rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-medium text-primary">
              {toFarsiNumber(String(goals.length))} هدف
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
              placeholder="جستجو در عنوان، کد یا توضیحات…"
              className="h-9 w-full rounded-lg border border-border bg-background pe-9 ps-3 text-sm"
            />
          </div>
          {showAddButton && !loading ? (
            <Button
              type="button"
              onClick={onCreateGoal}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-white"
            >
              <Plus className="size-4" />
              {ADD_PERFORMANCE_GOAL_LABEL}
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
          className="flex justify-center py-12"
          role="status"
          aria-live="polite"
        >
          <LoaderCircle className="size-6 animate-spin text-primary" />
          <span className="sr-only">در حال بارگذاری اهداف…</span>
        </div>
      ) : goals.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-12">
          <p className="max-w-md text-center text-sm text-text-secondary">
            {emptyStateHint ??
              (search.trim()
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
        <>
          <div className="data-table-viewport rounded-xl border border-border">
            <table className={`min-w-[40rem] ${dataTableClassName}`}>
              <thead className="border-b border-border bg-background text-xs text-text-secondary">
                <tr>
                  <th className={dataTableHeadCellClassName}>کد</th>
                  <th className={dataTableHeadCellClassName}>عنوان</th>
                  <th className={dataTableHeadCellClassName}>توضیحات</th>
                  {canManageRows ? (
                    <th className={dataTableHeadCellClassName}>عملیات</th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {pageGoals.map((goal) => {
                  const code = goalDefinitionCode(goal);
                  return (
                    <tr
                      key={goal.id}
                      className="border-b border-border/50 transition-colors last:border-0 hover:bg-background/40"
                    >
                      <td
                        className={`${dataTableBodyCellClassName} font-mono text-xs text-text-secondary`}
                      >
                        {code || "—"}
                      </td>
                      <td
                        className={`${dataTableBodyCellClassName} max-w-[12rem] truncate font-medium text-text-primary`}
                        title={goal.title}
                      >
                        {goal.title}
                      </td>
                      <td
                        className={`${dataTableBodyCellClassName} max-w-[20rem] truncate text-text-secondary`}
                        title={goal.description ?? undefined}
                      >
                        {goal.description?.trim() ? goal.description : "—"}
                      </td>
                      {canManageRows ? (
                        <td
                          className={`${dataTableBodyCellClassName} table-actions-cell`}
                        >
                          <span className="table-actions inline-flex gap-1">
                            <TableActionButton
                              icon={Eye}
                              label="مشاهدهٔ هدف عملکردی"
                              onClick={() => onViewGoal(goal.id)}
                            />
                            <TableActionButton
                              icon={Pencil}
                              label="ویرایش هدف عملکردی"
                              tone="primary"
                              onClick={() => onEditGoal(goal.id)}
                            />
                          </span>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-text-secondary">
              {toFarsiNumber(String(goals.length))} هدف — صفحه{" "}
              {toFarsiNumber(safePage)} از {toFarsiNumber(totalPages)}
            </p>
            <PaginationControls
              page={safePage}
              totalPages={totalPages}
              onPageChange={onPageChange}
            />
          </div>
        </>
      )}
    </section>
  );
}