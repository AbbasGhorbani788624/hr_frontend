import { useQuery } from "@tanstack/react-query";
import { hasEmployeeProfile } from "../../auth/authEmployee";
import { useAuth } from "../../auth/auth-context";
import { getEvaluationParticipationWorkbench } from "../api";
import { participationWorkbenchQueryKey } from "../evaluationParticipationQueryKeys";

export function useEvaluationParticipationWorkbench() {
  const { user } = useAuth();
  const hasEmployee = hasEmployeeProfile(user);
  const companyId = user?.employee?.companyId ?? "";

  const workbenchQuery = useQuery({
    queryKey: participationWorkbenchQueryKey(companyId),
    enabled: hasEmployee && Boolean(companyId),
    queryFn: () => getEvaluationParticipationWorkbench(companyId),
    refetchOnWindowFocus: true,
  });

  return { hasEmployee, companyId, workbenchQuery };
}