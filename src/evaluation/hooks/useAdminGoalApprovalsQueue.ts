import { useQuery } from "@tanstack/react-query";
import {
  getParticipationAdminGoalApprovals,
  type EvaluationParticipationAssignment,
} from "../api";

export type AdminGoalApprovalQueueItem = EvaluationParticipationAssignment;

export function useAdminGoalApprovalsQueue(
  companyId: string,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ["evaluation", companyId, "participation-admin-goal-approvals"],
    enabled: enabled && Boolean(companyId),
    queryFn: async () => {
      const payload = await getParticipationAdminGoalApprovals(companyId);
      return payload.items;
    },
  });
}