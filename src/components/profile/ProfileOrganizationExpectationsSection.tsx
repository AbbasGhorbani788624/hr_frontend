import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import {
  goalSourceLabel,
  scopeLabel,
} from "../performance-competency/labels";
import type { OrgScope } from "../performance-competency/types";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  selfProfileResolutionQueryOptions,
  employeeProfileResolutionQueryOptions,
} from "./profileInsightsQuery";
import type {
  ProfileResolutionCompetency,
  ProfileResolutionGoal,
} from "./profileInsightsTypes";
import {
  competencyMergeRuleLabel,
  competencyRelationshipTypeLabel,
} from "../performance-competency/labels";

const goalScopeOrder: OrgScope[] = [
  "COMPANY",
  "DEPARTMENT",
  "POSITION",
  "JOB",
  "EMPLOYEE",
];

function groupGoalsByScope(goals: ProfileResolutionGoal[]) {
  const map = new Map<OrgScope, ProfileResolutionGoal[]>();
  for (const scope of goalScopeOrder) {
    map.set(scope, []);
  }
  for (const goal of goals) {
    const list = map.get(goal.scope);
    if (list) {
      list.push(goal);
    }
  }
  return map;
}

function formatLevelRank(rank: number | undefined | null): string {
  if (rank == null || rank === 0) return "—";
  return toFarsiNumber(String(rank));
}

export function ProfileOrganizationExpectationsSection({
  mode = { type: "self" },
}: {
  mode?:
    | { type: "self" }
    | { type: "employee"; companyId: string; employeeId: string };
}) {
  const selfQuery = useQuery({
    ...selfProfileResolutionQueryOptions(),
    enabled: mode.type === "self",
  });

  const employeeQuery = useQuery({
    ...employeeProfileResolutionQueryOptions(
      mode.type === "employee" ? mode.companyId : "",
      mode.type === "employee" ? mode.employeeId : "",
    ),
    enabled: mode.type === "employee",
  });

  const query = mode.type === "self" ? selfQuery : employeeQuery;

  if (query.isLoading) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-bold text-text-primary">
          انتظارات تعریف‌شده توسط سازمان
        </h2>
        <InlineLoading />
      </section>
    );
  }

  if (query.isError || !query.data) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-bold text-text-primary">
          انتظارات تعریف‌شده توسط سازمان
        </h2>
        <p className="mt-2 text-xs text-danger">
          {getApiErrorMessage(query.error, "بارگذاری انتظارات سازمان ناموفق بود.")}
        </p>
      </section>
    );
  }

  const goals = query.data.goals ?? [];
  const competencies = query.data.competencies ?? [];
  const goalsByScope = groupGoalsByScope(goals);
  const hasGoals = goals.length > 0;
  const hasCompetencies = competencies.length > 0;

  return (
    <section
      id="profile-org-expectations"
      className="scroll-mt-4 space-y-4 rounded-2xl border border-border bg-surface p-5"
    >
      <div>
        <h2 className="text-sm font-bold text-text-primary">
          انتظارات تعریف‌شده توسط سازمان (مدیر / HR)
        </h2>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          اهداف عملکردی و شایستگی‌های مورد انتظار بر اساس شرکت، واحد، پست، شغل و
          سطح شخص — فقط مشاهده. ورودی عملکرد و شایستگی خودتان در تب‌های هر بخش است.
        </p>
      </div>

      <ExpectationSubsection title="اهداف عملکردی">
        {!hasGoals ? (
          <EmptyHint text="هنوز هدف عملکردی فعالی برای انتساب‌های فعلی شما محاسبه نشده است." />
        ) : (
          <div className="space-y-4">
            {goalScopeOrder.map((scope) => {
              const items = goalsByScope.get(scope) ?? [];
              if (items.length === 0) {
                return null;
              }
              return (
                <ExternalScopeBlock
                  key={scope}
                  scopeLabel={scopeLabel[scope]}
                  count={items.length}
                >
                  <ul className="space-y-2">
                    {items.map((goal) => (
                      <li
                        key={goal.data.id}
                        className="rounded-lg border border-border/70 bg-background px-3 py-2 text-sm"
                      >
                        <span className="font-semibold text-text-primary">
                          {goal.data.title}
                        </span>
                        {goal.data.source === "AI" ? (
                          <span className="mr-2 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                            {goalSourceLabel.AI}
                          </span>
                        ) : null}
                        {goal.data.description ? (
                          <p className="mt-1 text-xs leading-5 text-text-secondary">
                            {goal.data.description}
                          </p>
                        ) : null}
                        {goal.data.targetValue ? (
                          <p className="mt-1 text-[11px] text-text-secondary">
                            هدف: {toFarsiNumber(goal.data.targetValue)}
                            {goal.data.unit ? ` ${goal.data.unit}` : ""}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </ExternalScopeBlock>
              );
            })}
          </div>
        )}
      </ExpectationSubsection>

      <ExpectationSubsection title="شایستگی‌های مورد انتظار (سطح نهایی)">
        {!hasCompetencies ? (
          <EmptyHint text="هنوز انتظار شایستگی فعالی برای انتساب‌های فعلی شما محاسبه نشده است." />
        ) : (
          <ul className="space-y-2">
            {competencies.map((row) => (
              <CompetencySummaryRow key={row.data.competencyId} row={row} />
            ))}
          </ul>
        )}
      </ExpectationSubsection>
    </section>
  );
}

function CompetencySummaryRow({ row }: { row: ProfileResolutionCompetency }) {
  const contributions = row.provenance?.contributions ?? [];
  const sourceScopes = [
    ...new Set(
      contributions.map(
        (c) => scopeLabel[c.scope as keyof typeof scopeLabel] ?? c.scope,
      ),
    ),
  ];
  const finalRank =
    row.provenance?.finalLevelRank ??
    contributions.find((c) => c.levelRank)?.levelRank;

  return (
    <li className="rounded-lg border border-border/70 bg-background px-3 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-text-primary">
          {row.data.competencyName ?? "—"}
        </span>
        <span className="text-xs text-text-secondary">
          سطح نهایی: {formatLevelRank(finalRank)}
        </span>
      </div>
      {sourceScopes.length > 0 ? (
        <p className="mt-1 text-[11px] text-text-secondary">
          منابع: {sourceScopes.join(" · ")}
          {contributions[0]?.relationshipType
            ? ` — ${competencyRelationshipTypeLabel[contributions[0].relationshipType] ?? contributions[0].relationshipType}`
            : ""}
          {row.provenance?.mergeRule
            ? ` — ${competencyMergeRuleLabel[row.provenance.mergeRule] ?? row.provenance.mergeRule}`
            : ""}
        </p>
      ) : null}
    </li>
  );
}

function ExternalScopeBlock({
  scopeLabel: label,
  count,
  children,
}: {
  scopeLabel: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <div>
      <h4 className="text-xs font-bold text-text-primary">
        {label}{" "}
        <span className="font-normal text-text-secondary">
          ({toFarsiNumber(String(count))} هدف)
        </span>
      </h4>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function ExpectationSubsection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/40 p-4">
      <h3 className="text-xs font-bold text-primary">{title}</h3>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <p className="text-sm leading-6 text-text-secondary">{text}</p>
  );
}

function InlineLoading() {
  return (
    <div className="mt-3 flex items-center gap-2 text-xs text-text-secondary">
      <LoaderCircle className="size-4 animate-spin" />
      در حال بارگذاری…
    </div>
  );
}