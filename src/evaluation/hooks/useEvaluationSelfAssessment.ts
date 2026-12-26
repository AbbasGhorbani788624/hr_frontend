import { useQuery, type QueryClient } from "@tanstack/react-query";
import { getEvaluationSelfAssessment } from "../api";
import { evaluationSelfAssessmentKey } from "../evaluationAiChatKeys";

const ANALYSIS_POLL_MS = 2_500;

export function useEvaluationSelfAssessment(
  companyId: string,
  assignmentId: string,
  enabled = true,
) {
  const key = evaluationSelfAssessmentKey(companyId, assignmentId);

  return useQuery({
    queryKey: key,
    enabled: Boolean(companyId && assignmentId && enabled),
    queryFn: () => getEvaluationSelfAssessment(companyId, assignmentId),
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.analysisPending || data?.analysisChatPending) {
        return ANALYSIS_POLL_MS;
      }
      return false;
    },
  });
}

export function patchEvaluationSelfAssessmentCache(
  queryClient: QueryClient,
  companyId: string,
  assignmentId: string,
  data: Awaited<ReturnType<typeof getEvaluationSelfAssessment>>,
) {
  queryClient.setQueryData(
    evaluationSelfAssessmentKey(companyId, assignmentId),
    data,
  );
}