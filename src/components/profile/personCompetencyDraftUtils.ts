import type {
  AvailablePersonCompetency,
  PersonCompetencyDraft,
  PersonCompetencyEntry,
  PersonCompetencyLevel,
  PersonCompetencyPayload,
} from "./personCompetencySchema";

export function toDraft(
  entry: PersonCompetencyEntry,
  availableCompetencies: AvailablePersonCompetency[],
): PersonCompetencyDraft {
  const competency = availableCompetencies.find(
    ({ competencyId }) => competencyId === entry.competencyId,
  );
  const fallbackLevel: PersonCompetencyLevel = {
    id: entry.selfLevelId,
    level: entry.selfLevel,
    title: entry.selfLevelTitle,
    description: entry.selfLevelDescription,
    behavioralIndicators: null,
  };

  return {
    rowId: entry.id,
    competencyId: entry.competencyId,
    selfLevelId: entry.selfLevelId,
    evidence: entry.evidence ?? "",
    selectedCompetency: competency ?? null,
    competencyName: entry.competencyName,
    fallbackLevel,
  };
}

export function toPayload(row: PersonCompetencyDraft): PersonCompetencyPayload {
  return {
    competencyId: row.competencyId,
    selfLevelId: row.selfLevelId,
    evidence: row.evidence.trim() || null,
  };
}