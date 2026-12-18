export type StructureStepId =
  | "overview"
  | "units"
  | "positions"
  | "jobs"
  | "links";

const JOBS_STEP_QUERY_KEYS = ["jobId", "editJobId", "jobsView"] as const;

/** Apply a step change while preserving unrelated query keys (e.g. future filters). */
export function searchParamsForStructureStep(
  current: URLSearchParams,
  nextStep: StructureStepId,
): URLSearchParams {
  const next = new URLSearchParams(current);
  next.set("step", nextStep);

  if (nextStep !== "jobs") {
    for (const key of JOBS_STEP_QUERY_KEYS) {
      next.delete(key);
    }
  }

  return next;
}