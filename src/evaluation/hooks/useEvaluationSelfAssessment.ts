import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getEvaluationSelfAssessment } from "../api";
import { evaluationSelfAssessmentKey } from "../evaluationAiChatKeys";

const ANALYSIS_POLL_MS = 2_500;

export function useEvaluationSelfAssessment(
  companyId: string,
  assignmentId: string,
  enabled = true,
) {
  const queryClient = useQueryClient();
  const key = evaluationSelfAssessmentKey(companyId, assignmentId);

  return useQuery({
    queryKey: key,
    enabled: Boolean(companyId && assignmentId && enabled),
    queryFn: () => getEvaluationSelfAssessment(companyId, assignmentId),
    staleTime: 0,
    refetchOnMount: "always",
    refetchInterval: (query) =>
      query.state.data?.analysisPending ? ANALYSIS_POLL_MS : false,
  });
}

export function patchEvaluationSelfAssessmentCache(
  queryClient: ReturnType<typeof useQueryClient>,
  companyId: string,
  assignmentId: string,
  data: Awaited<ReturnType<typeof getEvaluationSelfAssessment>>,
) {
  queryClient.setQueryData(
    evaluationSelfAssessmentKey(companyId, assignmentId),
    data,
  );
}