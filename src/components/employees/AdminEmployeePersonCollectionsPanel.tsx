import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { PersonEducationSection } from "../profile/PersonEducationSection";
import { PersonExperienceSection } from "../profile/PersonExperienceSection";
import { PersonResumeUpload } from "../profile/PersonResumeUpload";
import { PersonTrainingSection } from "../profile/PersonTrainingSection";
import {
  personCollectionsPatchPath,
  personCollectionsQueryKey,
  type AdminPersonCollectionsResponse,
  type PersonCollectionsScope,
} from "../profile/personCollectionsScope";

export function AdminEmployeePersonCollectionsPanel({
  companyId,
  employeeId,
}: {
  companyId: string;
  employeeId: string;
}) {
  const scope: PersonCollectionsScope = {
    kind: "admin",
    companyId,
    employeeId,
  };
  const collectionsQuery = useQuery({
    queryKey: personCollectionsQueryKey(scope),
    queryFn: async () =>
      (
        await api.get<AdminPersonCollectionsResponse>(
          personCollectionsPatchPath(scope),
        )
      ).data.data,
  });
  const resumeFile = collectionsQuery.data?.resumeFile ?? null;

  return (
    <div className="space-y-5">
      <PersonResumeUpload scope={scope} resumeFile={resumeFile} />
      <PersonExperienceSection scope={scope} />
      <PersonEducationSection scope={scope} />
      <PersonTrainingSection scope={scope} />
    </div>
  );
}