import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import {
  competencyMergeRuleLabel,
  competencyRelationshipTypeLabel,
  importanceLabel,
  scopeLabel,
} from "../performance-competency/labels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { selfProfileResolutionQueryOptions } from "./profileInsightsQuery";
import type { ProfileResolutionCompetency } from "./profileInsightsTypes";
import {
  filterCompetenciesForJobAssignment,
  filterCompetenciesForPositionAssignment,
  filterGoalsForJobAssignment,
  filterGoalsForPositionAssignment,
} from "./profileInsightsTypes";
import { ProfilePerspectiveGoalsPanel } from "./ProfilePerspectiveGoalsPanel";

type Scope =
  | { kind: "job"; entityId: string; entityTitle: string }
  | { kind: "position"; entityId: string; entityTitle: string };

export function ProfileOrgExpectationsScopedPanel({
  scope,
  kind,
}: {
  scope: Scope;
  kind: "performance" | "competencies";
}) {
  const query = useQuery(selfProfileResolutionQueryOptions());

  const goals = useMemo(() => {
    const all = query.data?.goals ?? [];
    if (scope.kind === "job") {
      return filterGoalsForJobAssignment(all, scope.entityId);
    }
    return filterGoalsForPositionAssignment(all, scope.entityId);
  }, [query.data?.goals, scope]);

  const competencies = useMemo(() => {
    const all = query.data?.competencies ?? [];
    if (scope.kind === "job") {
      return filterCompetenciesForJobAssignment(all, scope.entityId);
    }
    return filterCompetenciesForPositionAssignment(all, scope.entityId);
  }, [query.data?.competencies, scope]);

  if (query.isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-text-secondary">
        <LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />
        در حال بارگذاری انتظارات سازمان…
      </div>
    );
  }

  if (query.isError) {
    return (
      <p className="text-sm text-danger" role="alert">
        {getApiErrorMessage(query.error, "بارگذاری انتظارات انجام نشد.")}
      </p>
    );
  }

  if (kind === "performance") {
    return (
      <ProfilePerspectiveGoalsPanel
        goals={goals}
        prefiltered
        heading={`اهداف عملکردی — ${scope.entityTitle}`}
        description="تعریف‌شده توسط سازمان برای این شغل/پست. قابل ویرایش نیست. دستاورد واقعی خود را در تب «پروفایل شخص › عملکرد» ثبت کنید."
      />
    );
  }

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-background/60 p-4 sm:p-5">
      <header>
        <h3 className="text-sm font-semibold text-text-primary">
          انتظارات شایستگی — {scope.entityTitle}
        </h3>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          از برآیند سطح شرکت، واحد، پست و شغل (فقط خواندنی). خودارزیابی را در
          تب «پروفایل شخص › شایستگی» ثبت کنید.
        </p>
      </header>
      {competencies.length === 0 ? (
        <p className="text-sm text-text-secondary">
          شایستگی مؤثر فعالی برای این انتساب در برآیند یافت نشد.
        </p>
      ) : (
        <ul className="space-y-3">
          {competencies.map((row) => (
            <CompetencyExpectationCard key={rowKey(row)} row={row} />
          ))}
        </ul>
      )}
    </section>
  );
}

function rowKey(row: ProfileResolutionCompetency) {
  return `${row.scope}-${row.data.competencyId}`;
}

function CompetencyExpectationCard({
  row,
}: {
  row: ProfileResolutionCompetency;
}) {
  const rank =
    row.provenance?.finalLevelRank ??
    row.provenance?.contributions?.find((c) => c.levelRank)?.levelRank ??
    null;

  return (
    <li className="rounded-xl border border-border bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-text-primary">
          {row.data.competencyName ?? "—"}
        </span>
        <span className="rounded-lg bg-primary-light/50 px-2 py-0.5 text-xs font-medium text-primary">
          {scopeLabel(row.scope as never)}
        </span>
        {row.relationshipType ? (
          <span className="text-xs text-text-secondary">
            {competencyRelationshipTypeLabel(row.relationshipType)}
          </span>
        ) : null}
      </div>
      <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-text-secondary">سطح مورد انتظار (برآیند)</dt>
          <dd className="font-semibold text-text-primary">
            {rank != null ? toFarsiNumber(String(rank)) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">قاعده تجمیع</dt>
          <dd className="font-semibold text-text-primary">
            {row.provenance?.mergeRule
              ? competencyMergeRuleLabel(row.provenance.mergeRule)
              : "—"}
          </dd>
        </div>
        {row.data.importance ? (
          <div>
            <dt className="text-text-secondary">اهمیت</dt>
            <dd>{importanceLabel(row.data.importance)}</dd>
          </div>
        ) : null}
      </dl>
      {row.provenance?.contributions?.length ? (
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer text-text-secondary">
            منابع انتظار
          </summary>
          <ul className="mt-2 space-y-1">
            {row.provenance.contributions.map((c, index) => (
              <li key={index} className="text-text-primary">
                {scopeLabel(c.scope as never)}
                {c.levelRank != null
                  ? ` — سطح ${toFarsiNumber(String(c.levelRank))}`
                  : ""}
                {c.importance
                  ? ` (${importanceLabel(c.importance)})`
                  : ""}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}