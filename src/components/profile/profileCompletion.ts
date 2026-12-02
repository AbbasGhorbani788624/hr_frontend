export type CompletionMeasure = {
  filled: number;
  total: number;
};

function isFilled(value: unknown) {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

export function measureCompletion<T extends object>(
  records: readonly T[],
  fields: readonly (keyof T)[],
  minimumRows = 0,
): CompletionMeasure {
  const totalRows = Math.max(records.length, minimumRows);
  let filled = 0;

  for (const record of records) {
    for (const field of fields) {
      if (isFilled(record[field])) filled += 1;
    }
  }

  return {
    filled,
    total: totalRows * fields.length,
  };
}

export function getCompletionPercent(
  ...measures: readonly CompletionMeasure[]
): number {
  const { filled, total } = measures.reduce(
    (result, measure) => ({
      filled: result.filled + measure.filled,
      total: result.total + measure.total,
    }),
    { filled: 0, total: 0 },
  );

  return total === 0 ? 0 : Math.round((filled / total) * 100);
}

export function averageCompletion(
  ...percentages: readonly (number | null)[]
): number | null {
  if (percentages.length === 0 || percentages.some((value) => value === null)) {
    return null;
  }

  const total = percentages.reduce<number>(
    (sum, value) => sum + (value ?? 0),
    0,
  );

  return Math.round(total / percentages.length);
}
