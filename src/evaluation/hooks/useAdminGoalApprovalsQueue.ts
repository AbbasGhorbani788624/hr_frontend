import { useQuery } from "@tanstack/react-query";
import {
  getParticipationAdminGoalApprovals,
  type EvaluationParticipationAssignment,
} from "../api";
import { participationAdminGoalApprovalsQueryKey } from "../evaluationParticipationQueryKeys";

export type AdminGoalApprovalQueueItem = EvaluationParticipationAssignment;

export function useAdminGoalApprovalsQueue(
  companyId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: participationAdminGoalApprovalsQueryKey(companyId),
    enabled: enabled && Boolean(companyId),
    queryFn: async () => {
      const payload = await getParticipationAdminGoalApprovals(companyId);
      return payload.items;
    },
  });
}