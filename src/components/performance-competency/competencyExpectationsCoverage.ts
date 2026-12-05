import { api } from "../../lib/api";
import {
  fetchAllActiveDepartments,
  fetchAllActiveJobs,
  fetchAllActivePositions,
} from "../../lib/orgCatalogFetch";
import { listProfilesParams } from "./entityProfileApi";
import type { EntityProfileSummary, JunctionCompetencyLine, OrgScope } from "./types";

export type CompetencyCoverageOwner = {
  scope: OrgScope;
  entityId: string;
  label: string;
};

export type EntityCompetencySummary = {
  scope: OrgScope;
  entityId: string;
  entityLabel: string;
  profileId: string | null;
  profileVersion: number | null;
  activeCount: number;
  draftCount: number;
  lines: JunctionCompetencyLine[];
};

async function fetchLinesForProfile(companyId: string, profileId: string) {
  const res = await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
    `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profileId)}/competency-lines`,
  );
  return res.data.data;
}

async function summarizeOwner(
  companyId: string,
  owner: CompetencyCoverageOwner,
): Promise<EntityCompetencySummary> {
  const entityKey = owner.scope === "COMPANY" ? companyId : owner.entityId;

  let profiles: EntityProfileSummary[] = [];
  try {
    const res = await api.get<{ success: true; data: EntityProfileSummary[] }>(
      `/companies/${encodeURIComponent(companyId)}/entity-profiles`,
      { params: listProfilesParams(owner.scope, entityKey) },
    );
    profiles = res.data.data;
  } catch {
    return emptySummary(owner);
  }

  const profile =
    profiles.find((p) => p.status === "ACTIVE") ?? profiles[0] ?? null;

  if (!profile) {
    return emptySummary(owner);
  }

  let lines: JunctionCompetencyLine[] = [];
  try {
    lines = await fetchLinesForProfile(companyId, profile.id);
  } catch {
    lines = [];
  }

  const relevant = lines.filter(
    (l) => l.status === "ACTIVE" || l.status === "DRAFT",
  );

  return {
    scope: owner.scope,
    entityId: owner.entityId,
    entityLabel: owner.label,
    profileId: profile.id,
    profileVersion: profile.version,
    activeCount: relevant.filter((l) => l.status === "ACTIVE").length,
    draftCount: relevant.filter((l) => l.status === "DRAFT").length,
    lines: relevant,
  };
}

function emptySummary(owner: CompetencyCoverageOwner): EntityCompetencySummary {
  return {
    scope: owner.scope,
    entityId: owner.entityId,
    entityLabel: owner.label,
    profileId: null,
    profileVersion: null,
    activeCount: 0,
    draftCount: 0,
    lines: [],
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

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  return results;
}

export async function loadCompetencyExpectationsCoverage(
  companyId: string,
  companyName: string,
) {
  const [departmentItems, positionItems, jobItems] = await Promise.all([
    fetchAllActiveDepartments(companyId),
    fetchAllActivePositions(),
    fetchAllActiveJobs(),
  ]);

  const owners: CompetencyCoverageOwner[] = [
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

  const allEntityRows = await mapPool(owners, 6, (owner) =>
    summarizeOwner(companyId, owner),
  );

  const scopeGoalStats = (scope: OrgScope) => {
    const rows = allEntityRows.filter((s) => s.scope === scope);
    let total = 0;
    let active = 0;
    for (const row of rows) {
      total += row.activeCount + row.draftCount;
      active += row.activeCount;
    }
    return { totalCompetencies: total, activeCompetencies: active };
  };

  return {
    allEntityRows,
    stats: {
      COMPANY: scopeGoalStats("COMPANY"),
      DEPARTMENT: scopeGoalStats("DEPARTMENT"),
      POSITION: scopeGoalStats("POSITION"),
      JOB: scopeGoalStats("JOB"),
    },
  };
}