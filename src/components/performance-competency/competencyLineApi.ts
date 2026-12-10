import type { JunctionCompetencyLine, OrgScope } from "./types";
import { levelFieldForScope } from "./entityProfileApi";

export function buildCompetencyLinePayload(
  scope: OrgScope,
  line: JunctionCompetencyLine,
) {
  const levelField = levelFieldForScope(scope);
  const levelId =
    line[levelField] ?? line.requiredLevelId ?? line.expectedLevelId ?? null;
  const payload: Record<string, unknown> = {
    competencyId: line.competencyId,
    [levelField]: levelId,
    importance: line.importance ?? "IMPORTANT",
    weight:
      line.weight != null && line.weight !== "" ? Number(line.weight) : null,
    description: line.description ?? null,
    assessmentMethod: line.assessmentMethod ?? null,
  };
  return payload;
}