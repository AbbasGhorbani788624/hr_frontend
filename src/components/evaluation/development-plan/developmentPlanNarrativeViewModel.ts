import type { DevelopmentPlanContent } from "../../../evaluation/developmentPlanApi";
import { normalizeDevelopmentPlanContent } from "../../../evaluation/developmentPlanContent";

const asStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
};

export type NarrativeFocusAreaViewModel = {
  id: string;
  title: string;
  rationale: string;
  timing: string | null;
  steps: string[];
  deliverables: string[];
  evidenceToKeep: string[];
  successMeasures: string[];
  /** When steps/deliverables are not separate (e.g. normalized API payload). */
  combinedActivities: string[];
};

export type DevelopmentPlanNarrativeViewModel = {
  narrativeTitle: string;
  summary: string;
  primaryPriority: string | null;
  focusAreas: NarrativeFocusAreaViewModel[];
  supplementalRecommendations: string[];
};

const unwrapRecord = (raw: unknown): Record<string, unknown> | null => {
  if (raw == null) {
    return null;
  }
  let record: unknown = raw;
  if (typeof record === "string") {
    try {
      record = JSON.parse(record);
    } catch {
      return null;
    }
  }
  if (typeof record !== "object" || record == null || Array.isArray(record)) {
    return null;
  }
  const objectRecord = record as Record<string, unknown>;
  if (
    objectRecord.structuredOutput &&
    typeof objectRecord.structuredOutput === "object" &&
    !Array.isArray(objectRecord.structuredOutput)
  ) {
    return unwrapRecord(objectRecord.structuredOutput);
  }
  return objectRecord;
};

const mapPriorityAction = (
  area: Record<string, unknown>,
  index: number,
): NarrativeFocusAreaViewModel | null => {
  const title = String(area.title ?? area.objective ?? "").trim();
  const rationale = String(
    area.rationale ?? area.description ?? area.why ?? area.outcome ?? "",
  ).trim();
  const steps = asStringArray(area.steps);
  const deliverables = asStringArray(area.deliverables);
  const combined = asStringArray(area.suggestedActivities);
  if (!title && !rationale) {
    return null;
  }
  return {
    id: `area-${index}-${title.slice(0, 24) || "untitled"}`,
    title: title || "حوزه توسعه",
    rationale,
    timing: typeof area.timing === "string" ? area.timing.trim() || null : null,
    steps,
    deliverables,
    evidenceToKeep: asStringArray(area.evidenceToKeep),
    successMeasures: asStringArray(area.successMeasures),
    combinedActivities:
      steps.length === 0 && deliverables.length === 0 ? combined : [],
  };
};

const mapNormalizedFocusArea = (
  area: NonNullable<DevelopmentPlanContent["focusAreas"]>[number],
  index: number,
): NarrativeFocusAreaViewModel => ({
  id: `area-${index}-${area.title.slice(0, 24)}`,
  title: area.title,
  rationale: area.rationale,
  timing: null,
  steps: [],
  deliverables: [],
  evidenceToKeep: [],
  successMeasures: [],
  combinedActivities: area.suggestedActivities ?? [],
});

export const buildDevelopmentPlanNarrativeViewModel = (
  raw: unknown,
): DevelopmentPlanNarrativeViewModel | null => {
  const record = unwrapRecord(raw);
  const normalized = normalizeDevelopmentPlanContent(raw);
  if (!normalized) {
    return null;
  }

  let focusAreas: NarrativeFocusAreaViewModel[] = [];

  if (record && Array.isArray(record.priorityActions) && record.priorityActions.length > 0) {
    focusAreas = record.priorityActions
      .map((item, index) =>
        item && typeof item === "object"
          ? mapPriorityAction(item as Record<string, unknown>, index)
          : null,
      )
      .filter((item): item is NarrativeFocusAreaViewModel => item != null);
  } else if (
    record &&
    Array.isArray(record.developmentObjectives) &&
    record.developmentObjectives.length > 0
  ) {
    focusAreas = record.developmentObjectives
      .map((item, index) =>
        item && typeof item === "object"
          ? mapPriorityAction(item as Record<string, unknown>, index)
          : null,
      )
      .filter((item): item is NarrativeFocusAreaViewModel => item != null);
  } else if (normalized.focusAreas?.length) {
    focusAreas = normalized.focusAreas.map(mapNormalizedFocusArea);
  }

  const supplementalFromRaw: string[] = record
    ? [
        ...asStringArray(record.overallRecommendations),
        ...asStringArray(record.successMeasures),
        ...asStringArray(record.recommendedCadence),
      ]
    : [];

  const supplementalRecommendations =
    supplementalFromRaw.length > 0
      ? supplementalFromRaw
      : [...(normalized.overallRecommendations ?? [])];

  return {
    narrativeTitle: normalized.title ?? "برنامه توسعه فردی",
    summary: normalized.summary ?? "",
    primaryPriority: focusAreas[0]?.title ?? null,
    focusAreas,
    supplementalRecommendations,
  };
};

export const truncatePersian = (text: string, maxLength: number) => {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) {
    return trimmed;
  }
  return `${trimmed.slice(0, maxLength).trim()}…`;
};