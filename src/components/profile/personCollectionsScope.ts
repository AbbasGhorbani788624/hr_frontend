import { queryOptions } from "@tanstack/react-query";
import { api } from "../../lib/api";
import {
  personProfileCollectionsQueryKey,
  type PersonProfileCollectionsResponse,
} from "./personProfileQuery";

export type PersonCollectionsScope =
  | { kind: "self" }
  | { kind: "admin"; companyId: string; employeeId: string };

export type PersonCollectionsResumeFile = {
  url: string;
  key?: string;
  originalFilename?: string;
} | null;

export type AdminPersonCollectionsData = {
  educations: PersonProfileCollectionsResponse["data"]["educations"];
  experiences: PersonProfileCollectionsResponse["data"]["experiences"];
  trainings: PersonProfileCollectionsResponse["data"]["trainings"];
  resumeFile: PersonCollectionsResumeFile;
};

export type AdminPersonCollectionsResponse = {
  success: true;
  message: string;
  data: AdminPersonCollectionsData;
};

export function personCollectionsQueryKey(scope: PersonCollectionsScope = {
  kind: "self",
}) {
  if (scope.kind === "self") {
    return personProfileCollectionsQueryKey;
  }
  return [
    "company",
    scope.companyId,
    "employee",
    scope.employeeId,
    "person-collections",
  ] as const;
}

export function personCollectionsPatchPath(scope: PersonCollectionsScope) {
  if (scope.kind === "self") {
    return "/me/profile/person/competencies";
  }
  return `/companies/${encodeURIComponent(scope.companyId)}/employees/${encodeURIComponent(scope.employeeId)}/person-collections`;
}

export function personResumeUploadPath(scope: PersonCollectionsScope) {
  if (scope.kind === "self") {
    return "/me/profile/person/resume";
  }
  return `${personCollectionsPatchPath(scope)}/resume`;
}

/** API path (under `/api`) for authenticated resume download. */
export function personResumeDownloadPath(scope: PersonCollectionsScope) {
  if (scope.kind === "self") {
    return "/me/profile/person/resume/download";
  }
  return `${personCollectionsPatchPath(scope)}/resume/download`;
}

export function personCollectionsQueryOptions(
  scope: PersonCollectionsScope = { kind: "self" },
) {
  const key = personCollectionsQueryKey(scope);

  return queryOptions({
    queryKey: key,
    queryFn: async (): Promise<PersonProfileCollectionsResponse> => {
      if (scope.kind === "self") {
        return (
          await api.get<PersonProfileCollectionsResponse>(
            "/me/profile/person/competencies",
          )
        ).data;
      }

      const url = personCollectionsPatchPath(scope);
      const res = await api.get<AdminPersonCollectionsResponse>(url);
      const collections = res.data.data;
      return {
        success: true as const,
        message: res.data.message,
        data: {
          educations: collections.educations,
          experiences: collections.experiences,
          trainings: collections.trainings,
          competencies: [],
          competencyDescription: null,
          availableCompetencies: [],
        },
      };
    },
  });
}