import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import {
  goalSourceLabel,
  scopeLabel,
} from "../performance-competency/labels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../ui/tableStyles";
import {
  competencyMergeRuleLabel,
  competencyRelationshipTypeLabel,
  importanceLabel,
} from "../performance-competency/labels";
import {
  employeeProfileResolutionQueryOptions,
  selfProfileResolutionQueryOptions,
} from "./profileInsightsQuery";
import {
  filterCompetenciesForPerspective,
  filterGoalsForPerspective,
  type ProfileExpectationFilter,
} from "./profileInsightsTypes";
import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

function formatLevelRank(rank: number | undefined | null): string {
  if (rank == null || rank === 0) return "—";
  return toFarsiNumber(String(rank));
}

export function ProfileOrgExpectationsPanel({
  mode,
  perspective,
  kind,
}: {
  mode:
    | { type: "self" }
    | { type: "employee"; companyId: string; employeeId: string };
  perspective: ProfileExpectationFilter;
  kind: "performance" | "competencies";
}) {
  const selfQuery = useQuery({
    ...selfProfileResolutionQueryOptions(),
    enabled: mode.type === "self",
  });

  const employeeCompanyId =
    mode.type === "employee" ? mode.companyId : "";
  const employeeId = mode.type === "employee" ? mode.employeeId : "";

  const employeeQuery = useQuery({
    ...employeeProfileResolutionQueryOptions(employeeCompanyId, employeeId),
    enabled: mode.type === "employee",
  });

  const query = mode.type === "self" ? selfQuery : employeeQuery;

  const title =
    kind === "performance"
      ? "اهداف عملکردی تعریف‌شده توسط سازمان"
      : "انتظارات شایستگی تعریف‌شده توسط سازمان";

  if (query.isLoading) {
    return (
      <ReadOnlyPanel title={title}>
        <InlineLoading />
      </ReadOnlyPanel>
    );
  }

  if (query.isError) {
    return (
      <ReadOnlyPanel title={title}>
        <p className="text-xs text-danger" role="alert">
          {getApiErrorMessage(query.error, "بارگذاری انتظارات سازمان ناموفق بود.")}
        </p>
      </ReadOnlyPanel>
    );
  }

  const data = query.data;
  if (!data) {
    return null;
  }

  if (kind === "performance") {
    const goals = filterGoalsForPerspective(data.goals ?? [], perspective);
    return (
      <ReadOnlyPanel title={title}>
        <p className="mb-3 text-[11px] leading-5 text-text-secondary">
          فقط مشاهده — از انتظارات منتشرشده در سطح شرکت، واحد، پست، شغل یا کارمند
          (بر اساس انتساب‌های فعال شما).
        </p>
        {goals.length === 0 ? (
          <p className="text-sm text-text-secondary">
            هنوز هدف عملکردی فعالی برای این بخش در برآیند شما نیست.
          </p>
        ) : (
          <ul className="space-y-2">
            {goals.map((goal) => (
              <li
                key={goal.data.id}
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-text-primary">
                    {goal.data.title}
                  </span>
                  <ScopeBadge scope={goal.scope} />
                  {goal.data.source === "AI" ? (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                      {goalSourceLabel.AI}
                    </span>
                  ) : null}
                </div>
                {goal.data.description ? (
                  <p className="mt-1 text-xs leading-5 text-text-secondary">
                    {goal.data.description}
                  </p>
                ) : null}
                <dl className="mt-2 grid gap-1 text-[11px] text-text-secondary sm:grid-cols-2">
                  {goal.data.measurementMethod ? (
                    <div>
                      <dt className="inline">روش سنجش: </dt>
                      <dd className="inline text-text-primary">
                        {goal.data.measurementMethod}
                      </dd>
                    </div>
                  ) : null}
                  {goal.data.targetValue ? (
                    <div>
                      <dt className="inline">هدف: </dt>
                      <dd className="inline text-text-primary">
                        {toFarsiNumber(goal.data.targetValue)}
                        {goal.data.unit ? ` ${goal.data.unit}` : ""}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ))}
          </ul>
        )}
      </ReadOnlyPanel>
    );
  }

  return (
    <CompetencyExpectationsBlock
      title={title}
      perspective={perspective}
      competencies={data.competencies ?? []}
    />
  );
}

function CompetencyExpectationsBlock({
  title,
  perspective,
  competencies,
}: {
  title: string;
  perspective: ProfileExpectationFilter;
  competencies: import("./profileInsightsTypes").ProfileResolutionCompetency[];
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const rows = filterCompetenciesForPerspective(competencies, perspective);

  return (
    <ReadOnlyPanel title={title}>
      <p className="mb-3 text-[11px] leading-5 text-text-secondary">
        سطح مورد انتظار از تعاریف سازمان — ورودی شایستگی خودتان در بخش بالا جداست.
      </p>
      {rows.length === 0 ? (
        <p className="text-sm text-text-secondary">
          هنوز انتظار شایستگی فعالی برای این بخش محاسبه نشده است.
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className={dataTableClassName}>
            <thead>
              <tr className="border-b border-border text-text-secondary">
                <th className={dataTableHeadCellClassName} />
                <th className={dataTableHeadCellClassName}>نام شایستگی</th>
                <th className={dataTableHeadCellClassName}>سطح نهایی</th>
                <th className={dataTableHeadCellClassName}>منابع</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const contributions = row.provenance?.contributions ?? [];
                const sourceScopes = [
                  ...new Set(
                    contributions.map(
                      (c) =>
                        scopeLabel[c.scope as keyof typeof scopeLabel] ?? c.scope,
                    ),
                  ),
                ];
                const finalRank =
                  row.provenance?.finalLevelRank ??
                  contributions.find((c) => c.levelRank)?.levelRank;
                const open = expandedId === row.data.competencyId;

                return (
                  <tr
                    key={row.data.competencyId}
                    className="border-b border-border/50 align-top"
                  >
                    <td className={`${dataTableBodyCellClassName} w-8`}>
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-label="جزئیات منابع"
                        onClick={() =>
                          setExpandedId(open ? null : row.data.competencyId)
                        }
                        className="rounded p-1 hover:bg-background"
                      >
                        <ChevronDown
                          className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
                        />
                      </button>
                    </td>
                    <td className={`${dataTableBodyCellClassName} text-right`}>
                      <div className="font-medium text-text-primary">
                        {row.data.competencyName ?? "—"}
                      </div>
                      {open ? (
                        <div className="mt-3 space-y-2 border-t border-border pt-2 text-xs">
                          <p className="text-text-secondary">
                            قانون ادغام:{" "}
                            {competencyMergeRuleLabel[row.provenance?.mergeRule ?? ""] ??
                              row.provenance?.mergeRule ??
                              "—"}
                          </p>
                          <table className="w-full text-[11px]">
                            <thead>
                              <tr className="text-text-secondary">
                                <th className="py-1 text-right font-normal">منبع</th>
                                <th className="py-1 text-right font-normal">نوع</th>
                                <th className="py-1 text-right font-normal">رتبه</th>
                              </tr>
                            </thead>
                            <tbody>
                              {contributions.map((c, i) => (
                                <tr key={`${c.scope}-${c.sourceEntityId ?? i}`}>
                                  <td className="py-1">
                                    {scopeLabel[c.scope as keyof typeof scopeLabel] ??
                                      c.scope}
                                  </td>
                                  <td className="py-1 text-text-secondary">
                                    {c.relationshipType
                                      ? competencyRelationshipTypeLabel[
                                          c.relationshipType
                                        ] ?? c.relationshipType
                                      : "—"}
                                  </td>
                                  <td className="py-1">
                                    {formatLevelRank(c.levelRank)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : null}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {formatLevelRank(finalRank)}
                    </td>
                    <td className={`${dataTableBodyCellClassName} text-xs text-text-secondary`}>
                      {sourceScopes.join(" · ") || "—"}
                      {row.data.importance ? (
                        <div className="mt-1">
                          {importanceLabel[row.data.importance] ?? row.data.importance}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </ReadOnlyPanel>
  );
}

function ScopeBadge({ scope }: { scope: string }) {
  return (
    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium text-text-secondary">
      {scopeLabel[scope as keyof typeof scopeLabel] ?? scope}
    </span>
  );
}

function ReadOnlyPanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-6 space-y-2 rounded-2xl border border-dashed border-border/80 bg-background/50 p-4">
      <h3 className="text-sm font-bold text-text-primary">{title}</h3>
      {children}
    </div>
  );
}

function InlineLoading() {
  return (
    <div className="flex items-center gap-2 text-xs text-text-secondary">
      <LoaderCircle className="size-4 animate-spin" />
      در حال بارگذاری…
    </div>
  );
}