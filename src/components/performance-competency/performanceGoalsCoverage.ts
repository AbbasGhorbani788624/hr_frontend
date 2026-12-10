import { api } from "../../lib/api";
import {
  fetchAllActiveDepartments,
  fetchAllActiveJobs,
  fetchAllActivePositions,
} from "../../lib/orgCatalogFetch";
import { listProfilesParams } from "./entityProfileApi";
import type { EntityProfileSummary, GoalDefinition, OrgScope } from "./types";

export type CoverageOwner = {
  scope: OrgScope;
  entityId: string;
  label: string;
};

export type EntityGoalSummary = {
  scope: OrgScope;
  entityId: string;
  entityLabel: string;
  profileId: string | null;
  profileVersion: number | null;
  profileStatus: string | null;
  activeCount: number;
  draftCount: number;
  goals: GoalDefinition[];
};

export type FlatGoalRow = {
  scope: OrgScope;
  entityId: string;
  entityLabel: string;
  goal: GoalDefinition;
};

async function fetchGoalsForProfile(companyId: string, profileId: string) {
  const res = await api.get<{ success: true; data: GoalDefinition[] }>(
    `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profileId)}/goal-definitions`,
  );
  return res.data.data;
}

async function summarizeOwner(
  companyId: string,
  owner: CoverageOwner,
): Promise<EntityGoalSummary> {
  const entityKey =
    owner.scope === "COMPANY" ? companyId : owner.entityId;

  let profiles: EntityProfileSummary[] = [];
  try {
    const res = await api.get<{ success: true; data: EntityProfileSummary[] }>(
      `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
      { params: listProfilesParams(owner.scope, entityKey) },
    );
    profiles = res.data.data;
  } catch {
    return {
      scope: owner.scope,
      entityId: owner.entityId,
      entityLabel: owner.label,
      profileId: null,
      profileVersion: null,
      profileStatus: null,
      activeCount: 0,
      draftCount: 0,
      goals: [],
    };
  }

  const profile =
    profiles.find((p) => p.status === "ACTIVE") ?? profiles[0] ?? null;

  if (!profile) {
    return {
      scope: owner.scope,
      entityId: owner.entityId,
      entityLabel: owner.label,
      profileId: null,
      profileVersion: null,
      profileStatus: null,
      activeCount: 0,
      draftCount: 0,
      goals: [],
    };
  }

  const goals = await fetchGoalsForProfile(companyId, profile.id);
  const relevant = goals.filter(
    (g) => g.status === "ACTIVE" || g.status === "DRAFT",
  );

  return {
    scope: owner.scope,
    entityId: owner.entityId,
    entityLabel: owner.label,
    profileId: profile.id,
    profileVersion: profile.version,
    profileStatus: profile.status,
    activeCount: relevant.filter((g) => g.status === "ACTIVE").length,
    draftCount: relevant.filter((g) => g.status === "DRAFT").length,
    goals: relevant,
  };
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const current = index;
      index += 1;
      results[current] = await mapper(items[current]);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => worker(),
  );
  await Promise.all(workers);
  return results;
}

export async function loadPerformanceGoalsCoverage(
  companyId: string,
  companyName: string,
) {
  const [departmentItems, positionItems, jobItems] = await Promise.all([
    fetchAllActiveDepartments(companyId),
    fetchAllActivePositions(),
    fetchAllActiveJobs(),
  ]);

  const owners: CoverageOwner[] = [
    {
      scope: "COMPANY",
      entityId: companyId,
      label: companyName || "شرکت",
    },
    ...departmentItems.map((d) => ({
      scope: "DEPARTMENT" as const,
      entityId: d.id,
      label: d.name,
    })),
    ...positionItems.map((p) => ({
      scope: "POSITION" as const,
      entityId: p.id,
      label: p.title,
    })),
    ...jobItems.map((j) => ({
      scope: "JOB" as const,
      entityId: j.id,
      label: j.title,
    })),
  ];

  const summaries = await mapPool(owners, 6, (owner) =>
    summarizeOwner(companyId, owner),
  );

  const withGoals = summaries.filter(
    (row) => row.activeCount > 0 || row.draftCount > 0,
  );

  const flatGoals: FlatGoalRow[] = [];
  for (const summary of withGoals) {
    for (const goal of summary.goals) {
      flatGoals.push({
        scope: summary.scope,
        entityId: summary.entityId,
        entityLabel: summary.entityLabel,
        goal,
      });
    }
  }

  flatGoals.sort((a, b) => {
    const scopeOrder: Record<string, number> = {
      COMPANY: 0,
      DEPARTMENT: 1,
      POSITION: 2,
      JOB: 3,
      EMPLOYEE: 4,
    };
    const sa = scopeOrder[a.scope];
    const sb = scopeOrder[b.scope];
    if (sa !== sb) return sa - sb;
    return a.entityLabel.localeCompare(b.entityLabel, "fa");
  });

  const scopeGoalStats = (scope: OrgScope) => {
    const rows = summaries.filter((s) => s.scope === scope);
    let totalGoals = 0;
    let activeGoals = 0;
    for (const row of rows) {
      totalGoals += row.activeCount + row.draftCount;
      activeGoals += row.activeCount;
    }
    return { totalGoals, activeGoals };
  };

  return {
    /** همهٔ موجودیت‌ها در هر سطح (حتی بدون هدف) */
    allEntityRows: summaries,
    summaries: withGoals,
    flatGoals,
    stats: {
      COMPANY: scopeGoalStats("COMPANY"),
      DEPARTMENT: scopeGoalStats("DEPARTMENT"),
      POSITION: scopeGoalStats("POSITION"),
      JOB: scopeGoalStats("JOB"),
    },
  };
}