import type { DevelopmentPlanContent } from "./developmentPlanApi";

const asStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
};

export const normalizeDevelopmentPlanContent = (
  raw: unknown,
): DevelopmentPlanContent | null => {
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
    return normalizeDevelopmentPlanContent(objectRecord.structuredOutput);
  }

  const title = String(
    objectRecord.title ?? objectRecord.planTitle ?? "",
  ).trim();

  const summaryParts = [
    objectRecord.summary,
    objectRecord.executiveSummary,
    objectRecord.closingNarrative,
  ]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);
  const summary = summaryParts.join("\n\n");

  const mapFocusArea = (area: unknown) => {
    if (!area || typeof area !== "object") {
      return null;
    }
    const areaObj = area as Record<string, unknown>;
    const areaTitle = String(areaObj.title ?? areaObj.objective ?? "").trim();
    const rationale = String(
      areaObj.rationale ??
        areaObj.description ??
        areaObj.why ??
        areaObj.outcome ??
        "",
    ).trim();
    const suggestedActivities = [
      ...asStringArray(areaObj.suggestedActivities),
      ...asStringArray(areaObj.steps),
      ...asStringArray(areaObj.deliverables),
    ];
    if (!areaTitle && !rationale) {
      return null;
    }
    return {
      title: areaTitle || "حوزه توسعه",
      rationale,
      suggestedActivities,
    };
  };

  let focusAreas = Array.isArray(objectRecord.focusAreas)
    ? objectRecord.focusAreas
        .map(mapFocusArea)
        .filter((area): area is NonNullable<typeof area> => area != null)
    : [];
  if (focusAreas.length === 0 && Array.isArray(objectRecord.priorityActions)) {
    focusAreas = objectRecord.priorityActions
      .map(mapFocusArea)
      .filter((area): area is NonNullable<typeof area> => area != null);
  }
  if (
    focusAreas.length === 0 &&
    Array.isArray(objectRecord.developmentObjectives)
  ) {
    focusAreas = objectRecord.developmentObjectives
      .map(mapFocusArea)
      .filter((area): area is NonNullable<typeof area> => area != null);
  }

  const overallRecommendations = [
    ...asStringArray(objectRecord.overallRecommendations),
    ...asStringArray(objectRecord.successMeasures),
    ...asStringArray(objectRecord.recommendedCadence),
  ];

  if (
    !title &&
    !summary &&
    focusAreas.length === 0 &&
    overallRecommendations.length === 0
  ) {
    return null;
  }

  return {
    title: title || "برنامه توسعه فردی",
    summary,
    focusAreas,
    overallRecommendations,
  };
};