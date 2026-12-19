import type { EvaluationCycle, EvaluationCycleInput } from "./api";

export type CycleFormValues = {
  name: string;
  description: string;
  purpose: string;
  startDate: string;
  endDate: string;
  initialEndsAt: string;
  duringEndsAt: string;
  finalEndsAt: string;
};

export function emptyCycleFormValues(): CycleFormValues {
  return {
    name: "",
    description: "",
    purpose: "",
    startDate: "",
    endDate: "",
    initialEndsAt: "",
    duringEndsAt: "",
    finalEndsAt: "",
  };
}

function toLocalDateTimeInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

export function cycleToFormValues(cycle: EvaluationCycle): CycleFormValues {
  return {
    name: cycle.name ?? "",
    description: cycle.description ?? "",
    purpose: cycle.purpose ?? "",
    startDate: cycle.startDate?.slice(0, 10) ?? "",
    endDate: cycle.endDate?.slice(0, 10) ?? "",
    initialEndsAt: cycle.initialEndsAt
      ? toLocalDateTimeInput(cycle.initialEndsAt)
      : "",
    duringEndsAt: cycle.duringEndsAt
      ? toLocalDateTimeInput(cycle.duringEndsAt)
      : "",
    finalEndsAt: cycle.finalEndsAt
      ? toLocalDateTimeInput(cycle.finalEndsAt)
      : "",
  };
}

export const CYCLE_PURPOSE_MAX_LENGTH = 500;

export function toCycleInput(values: CycleFormValues): EvaluationCycleInput {
  return {
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    purpose: values.purpose.trim(),
    startDate: values.startDate,
    endDate: values.endDate,
    initialEndsAt: new Date(values.initialEndsAt).toISOString(),
    duringEndsAt: new Date(values.duringEndsAt).toISOString(),
    finalEndsAt: new Date(values.finalEndsAt).toISOString(),
  };
}

export function cycleFormPurposeValid(values: CycleFormValues): boolean {
  const purpose = values.purpose.trim();
  return purpose.length >= 1 && purpose.length <= CYCLE_PURPOSE_MAX_LENGTH;
}

export function cycleFormDatesComplete(values: CycleFormValues): boolean {
  return Boolean(
    values.startDate &&
      values.endDate &&
      values.initialEndsAt &&
      values.duringEndsAt &&
      values.finalEndsAt,
  );
}

/** Enough to run participant preview (draft) and pick evaluators. */
export function cycleFormValidForAssignmentPreview(
  values: CycleFormValues,
): boolean {
  return Boolean(values.name.trim() && values.startDate);
}

/** Required before activating the cycle (persist + invite). */
export function cycleFormValid(values: CycleFormValues): boolean {
  return (
    Boolean(values.name.trim()) &&
    cycleFormPurposeValid(values) &&
    cycleFormDatesComplete(values)
  );
}

export function validateCyclePhaseDeadlines(
  values: CycleFormValues,
): string | null {
  if (!cycleFormDatesComplete(values)) {
    return "همهٔ تاریخ‌های دوره و مهلت فازها را تکمیل کنید.";
  }
  const deadlineTimes = [
    new Date(values.initialEndsAt),
    new Date(values.duringEndsAt),
    new Date(values.finalEndsAt),
  ].map((date) => date.getTime());
  if (
    deadlineTimes.some(Number.isNaN) ||
    !(
      deadlineTimes[0] < deadlineTimes[1] && deadlineTimes[1] < deadlineTimes[2]
    )
  ) {
    return "مهلت‌ها باید معتبر و به ترتیب فاز اولیه، حین دوره و نهایی باشند.";
  }
  return null;
}