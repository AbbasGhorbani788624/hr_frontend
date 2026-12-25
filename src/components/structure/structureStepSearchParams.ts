export type StructureStepId =
  | "overview"
  | "units"
  | "positions"
  | "jobs"
  | "assignments"
  | "versions";

/** Apply a step change while preserving unrelated query keys (e.g. future filters). */
export function searchParamsForStructureStep(
  current: URLSearchParams,
  nextStep: StructureStepId,
): URLSearchParams {
  const next = new URLSearchParams(current);
  next.set("step", nextStep);
  next.delete("jobsView");
  return next;
}