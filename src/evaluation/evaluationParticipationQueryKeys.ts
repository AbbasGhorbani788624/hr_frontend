import type { QueryClient } from "@tanstack/react-query";

/** Canonical key — must match `useEvaluationParticipationWorkbench`. */
export const participationWorkbenchQueryKey = (companyId: string) =>
  ["evaluation", companyId, "participation-workbench"] as const;

export const participationAdminGoalApprovalsQueryKey = (companyId: string) =>
  ["evaluation", companyId, "participation-admin-goal-approvals"] as const;

/** Expanded rows on participation hub — keep in sync with `ParticipationEvaluateeAnalysisListItems`. */
export const participationHubSelfAssessmentKey = (
  companyId: string,
  assignmentId: string,
) => ["evaluation", companyId, assignmentId, "hub-self-assessment"] as const;

export const participationHubFinalResultKey = (
  companyId: string,
  assignmentId: string,
) => ["evaluation", companyId, assignmentId, "hub-final-result"] as const;

export const participationHubFinalFormKey = (
  companyId: string,
  assignmentId: string,
) => ["evaluation", companyId, assignmentId, "hub-final-form"] as const;

export async function invalidateParticipationWorkbench(
  queryClient: QueryClient,
  companyId: string,
) {
  if (!companyId) {
    return;
  }
  await queryClient.invalidateQueries({
    queryKey: participationWorkbenchQueryKey(companyId),
  });
}

/** Goals workflow affects workbench rows and admin approval queue. */
export async function invalidateParticipationGoalsCartable(
  queryClient: QueryClient,
  companyId: string,
) {
  if (!companyId) {
    return;
  }
  await Promise.all([
    invalidateParticipationWorkbench(queryClient, companyId),
    queryClient.invalidateQueries({
      queryKey: participationAdminGoalApprovalsQueryKey(companyId),
    }),
  ]);
}

export type ParticipationCartableProgressScope =
  | "selfAssessment"
  | "finalForm"
  | "result";

/** Workbench + optional per-assignment hub detail queries after assignment progress. */
export async function invalidateParticipationAfterAssignmentProgress(
  queryClient: QueryClient,
  companyId: string,
  assignmentId: string,
  scope: ParticipationCartableProgressScope,
) {
  if (!companyId) {
    return;
  }
  const tasks: Promise<void>[] = [
    invalidateParticipationWorkbench(queryClient, companyId),
  ];
  if (scope === "selfAssessment") {
    tasks.push(
      queryClient.invalidateQueries({
        queryKey: participationHubSelfAssessmentKey(companyId, assignmentId),
      }),
    );
  }
  if (scope === "finalForm") {
    tasks.push(
      queryClient.invalidateQueries({
        queryKey: participationHubFinalFormKey(companyId, assignmentId),
      }),
    );
  }
  if (scope === "result") {
    tasks.push(
      queryClient.invalidateQueries({
        queryKey: participationHubFinalResultKey(companyId, assignmentId),
      }),
      queryClient.invalidateQueries({
        queryKey: participationHubFinalFormKey(companyId, assignmentId),
      }),
    );
  }
  await Promise.all(tasks);
}