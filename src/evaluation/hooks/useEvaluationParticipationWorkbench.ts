import { useQuery } from "@tanstack/react-query";
import { hasEmployeeProfile } from "../../auth/authEmployee";
import { useAuth } from "../../auth/auth-context";
import { getEvaluationParticipationWorkbench } from "../api";

export function useEvaluationParticipationWorkbench() {
  const { user } = useAuth();
  const hasEmployee = hasEmployeeProfile(user);
  const companyId = user?.employee?.companyId ?? "";

  const workbenchQuery = useQuery({
    queryKey: ["evaluation", companyId, "participation-workbench"],
    enabled: hasEmployee && Boolean(companyId),
    queryFn: () => getEvaluationParticipationWorkbench(companyId),
    refetchOnWindowFocus: true,
  });

  return { hasEmployee, companyId, workbenchQuery };
}