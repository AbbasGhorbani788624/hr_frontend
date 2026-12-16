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
import { loadCompetencyExpectationsCoverage } from "./competencyExpectationsCoverage";
import type { OrgScope } from "./types";

export const COMPETENCY_COVERAGE_SCOPES: { scope: OrgScope; title: string }[] =
  [
    { scope: "COMPANY", title: "شرکت" },
    { scope: "DEPARTMENT", title: "واحد سازمانی" },
    { scope: "POSITION", title: "پست سازمانی" },
    { scope: "JOB", title: "شغل" },
  ];

export type CompetencyCoverageDrill =
  | { kind: "none" }
  | { kind: "entities"; scope: OrgScope }
  | {
      kind: "lines";
      scope: OrgScope;
      entityId: string;
      entityLabel: string;
    };

type Props = {
  companyId: string;
  companyName: string;
  selectedScope: OrgScope | null;
  drill: CompetencyCoverageDrill;
  onScopeCardClick: (scope: OrgScope) => void;
  onOpenEntityLines: (
    scope: OrgScope,
    entityId: string,
    entityLabel: string,
  ) => void;
  onBackFromEntities: () => void;
  panelBelow: React.ReactNode | null;
};

export function CompetencyExpectationsCoverageSection({
  companyId,
  companyName,
  selectedScope,
  drill,
  onScopeCardClick,
  onOpenEntityLines,
  onBackFromEntities,
  panelBelow,
}: Props) {
  const coverageQuery = useQuery({
    queryKey: ["company", companyId, "competency-expectations-coverage"],
    enabled: Boolean(companyId),
    queryFn: () => loadCompetencyExpectationsCoverage(companyId, companyName),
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
        بارگذاری آمار ناموفق بود.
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
    COMPETENCY_COVERAGE_SCOPES.find((s) => s.scope === entityScope)?.title ?? "";
  const showEntityTable =
    drill.kind === "entities" &&
    entityScope != null &&
    entityScope !== "COMPANY";

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" role="tablist">
        {COMPETENCY_COVERAGE_SCOPES.map(({ scope, title }) => (
          <ScopeStatCard
            key={scope}
            title={title}
            total={
              stats[scope as keyof typeof stats]?.totalCompetencies ?? 0
            }
            active={
              stats[scope as keyof typeof stats]?.activeCompetencies ?? 0
            }
            selected={selectedScope === scope}
            onSelect={() => onScopeCardClick(scope)}
          />
        ))}
      </div>

      {showEntityTable ? (
        <section className="rounded-xl border border-border bg-background/30 p-4 sm:p-5">
          <Button
            type="button"
            onClick={onBackFromEntities}
            className="mb-3 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
          >
            <ArrowRight className="size-4" aria-hidden />
            بازگشت
          </Button>
          <h3 className="text-sm font-bold text-text-primary">{selectedTitle}</h3>
          <div className="data-table-viewport mt-4 rounded-lg border border-border">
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
                    className="border-b border-border/50 last:border-0"
                  >
                    <td
                      className={`${dataTableBodyCellClassName} text-right font-medium`}
                    >
                      {row.entityLabel}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {toFarsiNumber(String(row.activeCount))}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {toFarsiNumber(String(row.draftCount))}
                    </td>
                    <td className={`${dataTableBodyCellClassName} table-actions-cell`}>
                      <Button
                        type="button"
                        className={rowActionButtonPrimaryClassName}
                        onClick={() =>
                          onOpenEntityLines(
                            row.scope,
                            row.scope === "COMPANY" ? companyId : row.entityId,
                            row.entityLabel,
                          )
                        }
                      >
                        مشاهده شایستگی‌ها
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {drill.kind === "lines" && panelBelow ? (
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

function ScopeStatCard({
  title,
  total,
  active,
  selected,
  onSelect,
}: {
  title: string;
  total: number;
  active: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const pct = total > 0 ? Math.round((active / total) * 100) : 0;
  return (
    <Button
      type="button"
      onClick={onSelect}
      className={`flex w-full flex-col gap-3 rounded-xl border p-4 text-right transition-all ${
        selected
          ? "border-primary bg-primary/10 ring-1 ring-primary/20"
          : "border-border bg-surface hover:border-primary/40"
      }`}
    >
      <span className="text-xs font-medium text-text-secondary">{title}</span>
      <dl className="grid grid-cols-2 gap-2">
        <div>
          <dt className="text-[11px] text-text-secondary">کل</dt>
          <dd className="text-xl font-bold">{toFarsiNumber(String(total))}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-text-secondary">فعال</dt>
          <dd className="text-xl font-bold text-success">
            {toFarsiNumber(String(active))}
          </dd>
        </div>
      </dl>
      <div className="h-1.5 rounded-full bg-border/80">
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${pct}%` }}
        />
      </div>
    </Button>
  );
}