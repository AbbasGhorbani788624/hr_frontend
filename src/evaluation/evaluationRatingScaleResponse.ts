/** Reads numeric score from legacy integers or normalized rating objects. */
export function parseRatingScaleScore(raw: unknown): number | null {
  if (raw == null || raw === "") {
    return null;
  }
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const fromObject = Number((raw as { score?: unknown }).score);
    if (Number.isInteger(fromObject)) {
      return fromObject;
    }
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (trimmed === "") {
      return null;
    }
    try {
      const parsed = JSON.parse(trimmed) as { score?: unknown };
      if (parsed && typeof parsed === "object" && parsed.score != null) {
        const nested = Number(parsed.score);
        if (Number.isInteger(nested)) {
          return nested;
        }
      }
    } catch {
      // ignore
    }
  }
  const direct = Number(raw);
  return Number.isInteger(direct) ? direct : null;
}

export type NormalizedRatingScaleAnswer = {
  score: number;
  label: string;
  description?: string | null;
  goalTitle?: string;
  successCriteria?: string;
};

export function isNormalizedRatingScaleAnswer(
  value: unknown,
): value is NormalizedRatingScaleAnswer {
  return (
    Boolean(value) &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Number.isInteger(Number((value as NormalizedRatingScaleAnswer).score)) &&
    typeof (value as NormalizedRatingScaleAnswer).label === "string" &&
    (value as NormalizedRatingScaleAnswer).label.trim() !== ""
  );
}