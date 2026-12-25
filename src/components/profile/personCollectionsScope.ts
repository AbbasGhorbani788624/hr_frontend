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

export function personCollectionsQueryOptions(
  scope: PersonCollectionsScope = { kind: "self" },
) {
  if (scope.kind === "self") {
    return queryOptions({
      queryKey: personProfileCollectionsQueryKey,
      queryFn: async () =>
        (
          await api.get<PersonProfileCollectionsResponse>(
            "/me/profile/person/competencies",
          )
        ).data,
    });
  }

  const key = personCollectionsQueryKey(scope);
  const url = personCollectionsPatchPath(scope);

  return queryOptions({
    queryKey: key,
    queryFn: async () => {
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
      } as PersonProfileCollectionsResponse;
    },
  });
}