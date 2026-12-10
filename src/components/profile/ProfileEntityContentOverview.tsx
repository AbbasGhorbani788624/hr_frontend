import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { GoalDefinition, JunctionCompetencyLine, OrgScope } from "../performance-competency/types";
import { useEnrichedCompetencyLines } from "../performance-competency/useEnrichedCompetencyLines";
import { useGoalsListProfile } from "../performance-competency/useGoalsListProfile";

export function ProfileEntityContentOverview({
  companyId,
  scope,
  entityId,
  kind,
}: {
  companyId: string;
  scope: OrgScope;
  entityId: string;
  kind: "performance" | "competencies";
}) {
  const { activeProfile: managerProfile, profilesQuery: managerProfilesQuery } =
    useGoalsListProfile(companyId, scope, entityId, "MANAGER");
  const { activeProfile: aiProfile, profilesQuery: aiProfilesQuery } =
    useGoalsListProfile(companyId, scope, entityId, "AI");

  const goalsQuery = useQuery({
    queryKey: ["company", companyId, "goal-definitions", managerProfile?.id],
    enabled: Boolean(managerProfile?.id),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: GoalDefinition[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(managerProfile!.id)}/goal-definitions`,
        )
      ).data.data,
  });
  const managerLinesQuery = useQuery({
    queryKey: ["company", companyId, "profile-view-competency-lines", managerProfile?.id],
    enabled: kind === "competencies" && Boolean(managerProfile?.id),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(managerProfile!.id)}/competency-lines`,
        )
      ).data.data,
  });
  const aiLinesQuery = useQuery({
    queryKey: ["company", companyId, "profile-view-competency-lines", "AI", aiProfile?.id],
    enabled: kind === "competencies" && Boolean(aiProfile?.id),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(aiProfile!.id)}/competency-lines`,
        )
      ).data.data,
  });

  const managerLines = (managerLinesQuery.data ?? []).filter(
    (line) => line.status === "ACTIVE",
  );
  const aiLines = (aiLinesQuery.data ?? []).filter(
    (line) => line.status === "ACTIVE",
  );
  const { enriched: managerCompetencies, loading: managerEnrichmentLoading } =
    useEnrichedCompetencyLines(companyId, scope, managerLines);
  const { enriched: aiCompetencies, loading: aiEnrichmentLoading } =
    useEnrichedCompetencyLines(companyId, scope, aiLines);

  const queries = [
    managerProfilesQuery,
    aiProfilesQuery,
    goalsQuery,
    managerLinesQuery,
    aiLinesQuery,
  ];
  const isLoading =
    queries.some((query) => query.isLoading) ||
    managerEnrichmentLoading ||
    aiEnrichmentLoading;
  const error = queries.find((query) => query.isError)?.error;

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center text-sm text-text-secondary">
        <LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />
        در حال بارگذاری اطلاعات رسمی شرکت…
      </div>
    );
  }
  if (error) {
    return (
      <p className="rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger" role="alert">
        {getApiErrorMessage(error, "بارگذاری اطلاعات عملکرد و شایستگی انجام نشد.")}
      </p>
    );
  }

  if (kind === "performance") {
    const activeGoals = (goalsQuery.data ?? []).filter(
      (goal) => goal.status === "ACTIVE",
    );
    return (
      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
        <h2 className="font-bold text-text-primary">اهداف عملکرد شرکت</h2>
        {activeGoals.length === 0 ? (
          <p className="mt-3 text-sm text-text-secondary">هدف عملکرد فعالی برای شرکت ثبت نشده است.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {activeGoals.map((goal) => (
              <li key={goal.id} className="rounded-xl border border-border bg-background p-4">
                <h3 className="text-sm font-semibold text-text-primary">{goal.title}</h3>
                {goal.description ? (
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{goal.description}</p>
                ) : null}
                {goal.targetValue != null ? (
                  <p className="mt-2 text-xs text-text-secondary">
                    هدف: {toFarsiNumber(String(goal.targetValue))} {goal.unit ?? ""}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <CompetencySourceSection
        title="شایستگی‌های تعریف‌شده توسط مدیر"
        items={managerCompetencies}
        emptyMessage="شایستگی فعالی برای شرکت ثبت نشده است."
      />
      <CompetencySourceSection
        title="شایستگی‌های تولیدشده توسط هوش مصنوعی"
        items={aiCompetencies}
        emptyMessage="هنوز خروجی فعال هوش مصنوعی برای شرکت وجود ندارد."
      />
    </div>
  );
}

function CompetencySourceSection({
  title,
  items,
  emptyMessage,
}: {
  title: string;
  items: ReturnType<typeof useEnrichedCompetencyLines>["enriched"];
  emptyMessage: string;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h2 className="font-bold text-text-primary">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-text-secondary">{emptyMessage}</p>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {items.map((item) => (
            <li key={item.line.id} className="rounded-xl border border-border bg-background p-4">
              <h3 className="text-sm font-semibold text-text-primary">{item.competencyName}</h3>
              <p className="mt-1 text-xs text-text-secondary">
                سطح مورد انتظار: {item.levelLabel}
              </p>
              {item.line.description ? (
                <p className="mt-2 text-sm leading-6 text-text-secondary">{item.line.description}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
