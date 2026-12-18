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

export function toCycleInput(values: CycleFormValues): EvaluationCycleInput {
  return {
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    purpose: values.purpose.trim() || undefined,
    startDate: values.startDate,
    endDate: values.endDate,
    initialEndsAt: new Date(values.initialEndsAt).toISOString(),
    duringEndsAt: new Date(values.duringEndsAt).toISOString(),
    finalEndsAt: new Date(values.finalEndsAt).toISOString(),
  };
}

export function cycleFormValid(values: CycleFormValues): boolean {
  return Boolean(
    values.name.trim() &&
      values.startDate &&
      values.endDate &&
      values.initialEndsAt &&
      values.duringEndsAt &&
      values.finalEndsAt,
  );
}