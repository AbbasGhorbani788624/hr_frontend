import type {
  AvailablePersonCompetency,
  PersonCompetencyEntry,
} from "./personCompetencySchema";
import type {
  JobCompetencyEntry,
  JobProfileCompetencyOption,
} from "./jobProfileSchema";
import type { ProfileResolutionCompetency } from "./profileInsightsTypes";
import { filterCompetenciesForJobAssignment } from "./profileInsightsTypes";

export function jobCompetencyOptionsToAvailable(
  options: JobProfileCompetencyOption[],
): AvailablePersonCompetency[] {
  return options.map((option) => ({
    competencyId: option.competencyId,
    name: option.name,
    description: option.description,
    competencyType: option.competencyType,
    expectedLevelId: option.requiredLevelId,
    expectedLevel: option.requiredLevel.level,
    expectedLevelTitle: option.requiredLevel.title,
    levels: option.levels.map((level) => ({
      id: level.id,
      level: level.level,
      title: level.title,
      description: level.description,
    })),
  }));
}

export function jobCompetencyEntryToPersonShape(
  entry: JobCompetencyEntry,
): PersonCompetencyEntry {
  return {
    id: entry.id,
    competencyId: entry.competencyId,
    competencyName: entry.competencyName,
    competencyDescription: entry.competencyDescription,
    competencyType: entry.competencyType,
    selfLevelId: entry.selfLevelId,
    selfLevel: entry.selfLevel,
    selfLevelTitle: entry.selfLevelTitle,
    selfLevelDescription: entry.selfLevelDescription,
    evidence: entry.evidence,
    source: entry.source,
  };
}

/** Resolution rows we can persist on this job assignment (backend allows only job-catalog IDs). */
export function effectiveCompetenciesForJobCatalog(
  resolutionRows: ProfileResolutionCompetency[],
  jobId: string,
  catalogCompetencyIds: Set<string>,
): ProfileResolutionCompetency[] {
  return filterCompetenciesForJobAssignment(resolutionRows, jobId).filter(
    (row) => catalogCompetencyIds.has(row.data.competencyId),
  );
}