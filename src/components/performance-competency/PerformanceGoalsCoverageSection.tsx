import { Button } from "../ui/Button";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionButtonPrimaryClassName,
} from "../ui/tableStyles";
import { loadPerformanceGoalsCoverage } from "./performanceGoalsCoverage";
import type { OrgScope } from "./types";

export const COVERAGE_SCOPES: { scope: OrgScope; title: string }[] = [
  { scope: "COMPANY", title: "شرکت" },
  { scope: "DEPARTMENT", title: "واحد سازمانی" },
  { scope: "POSITION", title: "پست سازمانی" },
  { scope: "JOB", title: "شغل" },
];

export type GoalsCoverageDrill =
  | { kind: "none" }
  | { kind: "entities"; scope: OrgScope }
  | {
      kind: "goals";
      scope: OrgScope;
      entityId: string;
      entityLabel: string;
    };

type PerformanceGoalsCoverageSectionProps = {
  companyId: string;
  companyName: string;
  selectedScope: OrgScope | null;
  drill: GoalsCoverageDrill;
  onScopeCardClick: (scope: OrgScope) => void;
  onOpenEntityGoals: (
    scope: OrgScope,
    entityId: string,
    entityLabel: string,
  ) => void;
  onBackFromEntities: () => void;
  panelBelow: React.ReactNode | null;
};

export function PerformanceGoalsCoverageSection({
  companyId,
  companyName,
  selectedScope,
  drill,
  onScopeCardClick,
  onOpenEntityGoals,
  onBackFromEntities,
  panelBelow,
}: PerformanceGoalsCoverageSectionProps) {
  const coverageQuery = useQuery({
    queryKey: ["company", companyId, "performance-goals-coverage"],
    enabled: Boolean(companyId),
    queryFn: () => loadPerformanceGoalsCoverage(companyId, companyName),
    staleTime: 60_000,
  });

  if (coverageQuery.isLoading) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background/40 p-8">
        <LoaderCircle className="size-6 animate-spin text-primary" aria-hidden />
        <p className="text-sm text-text-secondary">در حال بارگذاری آمار…</p>
      </div>
    );
  }

  if (coverageQuery.isError) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/5 p-5 text-sm text-danger">
        بارگذاری آمار ناموفق بود. صفحه را دوباره بارگذاری کنید.
      </div>
    );
  }

  const { stats, allEntityRows } = coverageQuery.data!;

  const entityScope =
    drill.kind === "entities" ? drill.scope : selectedScope;
  const scopeRows =
    entityScope != null
      ? allEntityRows.filter((row) => row.scope === entityScope)
      : [];

  const selectedTitle =
    COVERAGE_SCOPES.find((s) => s.scope === entityScope)?.title ?? "";

  const showEntityTable =
    drill.kind === "entities" && entityScope != null && entityScope !== "COMPANY";

  return (
    <div className="space-y-4">
      <div
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        role="tablist"
        aria-label="سطح سازمانی"
      >
        {COVERAGE_SCOPES.map(({ scope, title }) => {
          const active = selectedScope === scope;
          const stat = stats[scope as keyof typeof stats] ?? {
            totalGoals: 0,
            activeGoals: 0,
          };
          return (
            <ScopeStatCard
              key={scope}
              scope={scope}
              title={title}
              totalGoals={stat.totalGoals}
              activeGoals={stat.activeGoals}
              selected={active}
              onSelect={() => onScopeCardClick(scope)}
            />
          );
        })}
      </div>

      {showEntityTable ? (
        <section
          className="rounded-xl border border-border bg-background/30 p-4 sm:p-5"
          role="region"
          aria-label={selectedTitle}
        >
          <Button
            type="button"
            onClick={onBackFromEntities}
            className="mb-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
          >
            <ArrowRight className="size-4" aria-hidden />
            بازگشت
          </Button>
          <div className="mb-4">
            <h3 className="text-sm font-bold text-text-primary">
              {selectedTitle}
            </h3>
            <p className="mt-0.5 text-xs text-text-secondary">
              برای دیدن اهداف هر مورد، «مشاهده اهداف» را بزنید
            </p>
          </div>

          {scopeRows.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-text-secondary">
              موردی در این سطح ثبت نشده است.
            </p>
          ) : (
            <div className="data-table-viewport rounded-lg border border-border">
              <table className={dataTableClassName}>
                <thead>
                  <tr className="border-b border-border bg-surface/80 text-text-secondary">
                    <th className={dataTableHeadCellClassName}>نام</th>
                    <th className={dataTableHeadCellClassName}>فعال</th>
                    <th className={dataTableHeadCellClassName}>غیرفعال</th>
                    <th className={dataTableHeadCellClassName}>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {scopeRows.map((row) => (
                    <tr
                      key={`${row.scope}-${row.entityId}`}
                      className="border-b border-border/50 transition-colors last:border-0 hover:bg-surface/50"
                    >
                      <td
                        className={`${dataTableBodyCellClassName} max-w-[14rem] truncate text-right font-medium`}
                        title={row.entityLabel}
                      >
                        {row.entityLabel}
                      </td>
                      <td className={dataTableBodyCellClassName}>
                        <CountBadge
                          value={row.activeCount}
                          tone={row.activeCount > 0 ? "success" : "muted"}
                        />
                      </td>
                      <td className={dataTableBodyCellClassName}>
                        <CountBadge
                          value={row.draftCount}
                          tone={row.draftCount > 0 ? "warning" : "muted"}
                        />
                      </td>
                      <td className={`${dataTableBodyCellClassName} table-actions-cell`}>
                        <Button
                          type="button"
                          className={rowActionButtonPrimaryClassName}
                          onClick={() =>
                            onOpenEntityGoals(
                              row.scope,
                              row.scope === "COMPANY"
                                ? companyId
                                : row.entityId,
                              row.entityLabel,
                            )
                          }
                        >
                          مشاهده اهداف
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {drill.kind === "goals" && panelBelow ? (
        <section className="rounded-xl border border-border bg-background/30 p-4 sm:p-5">
          {panelBelow}
        </section>
      ) : null}

      {drill.kind === "none" && selectedScope == null ? (
        <p className="text-center text-xs text-text-secondary py-1">
          یک سطح را انتخاب کنید.
        </p>
      ) : null}
    </div>
  );
}

function CountBadge({
  value,
  tone,
}: {
  value: number;
  tone: "success" | "warning" | "muted";
}) {
  const tones = {
    success: "bg-success/15 text-success",
    warning: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    muted: "bg-border/60 text-text-secondary",
  };
  return (
    <span
      className={`inline-flex min-w-7 justify-center rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${tones[tone]}`}
    >
      {toFarsiNumber(String(value))}
    </span>
  );
}

function ScopeStatCard({
  scope,
  title,
  totalGoals,
  activeGoals,
  selected,
  onSelect,
}: {
  scope: OrgScope;
  title: string;
  totalGoals: number;
  activeGoals: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const pct =
    totalGoals > 0 ? Math.round((activeGoals / totalGoals) * 100) : 0;

  return (
    <Button
      type="button"
      role="tab"
      id={`goals-coverage-tab-${scope}`}
      aria-selected={selected}
      onClick={onSelect}
      className={`flex w-full flex-col gap-3 rounded-xl border p-4 text-right transition-all ${
        selected
          ? "border-primary bg-primary/10 shadow-md ring-1 ring-primary/20"
          : "border-border bg-surface hover:border-primary/40 hover:shadow-sm"
      }`}
    >
      <span className="text-xs font-medium text-text-secondary">{title}</span>
      <dl className="grid grid-cols-2 gap-2 text-right">
        <div>
          <dt className="text-[11px] text-text-secondary">کل اهداف</dt>
          <dd className="text-xl font-bold tabular-nums text-text-primary">
            {toFarsiNumber(String(totalGoals))}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-text-secondary">فعال</dt>
          <dd className="text-xl font-bold tabular-nums text-success">
            {toFarsiNumber(String(activeGoals))}
          </dd>
        </div>
      </dl>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-border/80"
        aria-hidden
      >
        <div
          className={`h-full rounded-full transition-all ${
            pct === 100
              ? "bg-success"
              : activeGoals > 0
                ? "bg-primary"
                : "bg-border"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </Button>
  );
}