import type { ProfileResolutionCompetency } from "./profileInsightsTypes";
import type {
  AvailablePersonCompetency,
  PersonCompetencyEntry,
} from "./personCompetencySchema";

export type ExpectedSelfAssessmentRow = {
  competencyId: string;
  competencyName: string;
  expectedLevelRank: number | null;
  expectedLevelTitle: string | null;
  selfLevelId: string;
  evidence: string;
  levels: AvailablePersonCompetency["levels"];
};

export function effectiveCompetencyIds(
  rows: ProfileResolutionCompetency[],
): Set<string> {
  return new Set(rows.map((row) => row.data.competencyId));
}

export function buildExpectedSelfAssessmentRows(
  effective: ProfileResolutionCompetency[],
  available: AvailablePersonCompetency[],
  saved: PersonCompetencyEntry[],
): ExpectedSelfAssessmentRow[] {
  const savedById = new Map(
    saved.map((entry) => [entry.competencyId, entry]),
  );
  const byCompetency = new Map<string, ProfileResolutionCompetency>();

  for (const row of effective) {
    const id = row.data.competencyId;
    if (!byCompetency.has(id)) {
      byCompetency.set(id, row);
    }
  }

  return [...byCompetency.values()]
    .map((row) => {
      const competencyId = row.data.competencyId;
      const meta = available.find((item) => item.competencyId === competencyId);
      const savedEntry = savedById.get(competencyId);
      const finalRank =
        row.provenance?.finalLevelRank ??
        row.provenance?.contributions?.find((c) => c.levelRank)?.levelRank ??
        null;
      const levelFromMeta =
        finalRank != null
          ? meta?.levels.find((level) => level.level === finalRank)
          : null;

      return {
        competencyId,
        competencyName: row.data.competencyName ?? meta?.name ?? "—",
        expectedLevelRank: finalRank,
        expectedLevelTitle: levelFromMeta?.title ?? null,
        selfLevelId: savedEntry?.selfLevelId ?? "",
        evidence: savedEntry?.evidence ?? "",
        levels: meta?.levels ?? [],
      };
    })
    .sort((a, b) => a.competencyName.localeCompare(b.competencyName, "fa"));
}

export function supplementaryEntries(
  saved: PersonCompetencyEntry[],
  expectedIds: Set<string>,
): PersonCompetencyEntry[] {
  return saved.filter((entry) => !expectedIds.has(entry.competencyId));
}