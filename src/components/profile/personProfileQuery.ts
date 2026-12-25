import { queryOptions } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type { CompanyProfile } from "./companyProfileSchema";
import type {
  PersonEducation,
  PersonExperience,
  PersonTraining,
} from "./personCollectionsSchema";
import type { PersonCompetencyProfile } from "./personCompetencySchema";
import type { JobProfileResponse } from "./jobProfileSchema";
import type { PositionProfileResponse } from "./positionProfileSchema";

export type PersonProfileCollectionsResponse = {
  success: true;
  message: string;
  data: PersonCompetencyProfile & {
    educations: (PersonEducation & { id: string })[];
    experiences: (PersonExperience & { id: string })[];
    trainings: (PersonTraining & { id: string })[];
  };
};

export const personProfileCollectionsQueryKey = [
  "profile",
  "person",
  "collections",
] as const;

export const personBasicProfileQueryKey = [
  "profile",
  "person",
  "basic",
] as const;

export const personPerformanceQueryKey = [
  "profile",
  "person",
  "performance",
] as const;

export const jobProfileQueryKey = ["profile", "jobs"] as const;

export const positionProfileQueryKey = ["profile", "positions"] as const;

export const companyProfileQueryKey = ["profile", "company"] as const;

export type PersonBasicProfileResponse = {
  success: true;
  message: string;
  data: {
    id: string;
    firstName: string;
    lastName: string;
    fatherName: string | null;
    nationalCode: string | null;
    birthDate: string | null;
    phone: string | null;
    email: string | null;
    description: string | null;
    resumeFile?: { url: string; key?: string } | null;
    resume: string | null;
    employeeCode: string | null;
    employmentType: string | null;
    employmentStatus: string;
    hireDate: string | null;
    terminationDate: string | null;
    contractStartDate: string | null;
    contractEndDate: string | null;
  };
};

export type PersonPerformanceProfileResponse = {
  success: true;
  message: string;
  data: {
    description: string | null;
    performances: {
      id: string;
      title: string;
      description: string | null;
      expectedResult: string | null;
      actualResult: string | null;
      selfScore: number | null;
      periodStart: string | null;
      periodEnd: string | null;
      evidenceFileId: string | null;
    }[];
  };
};

export type CompanyProfileResponse = {
  success: true;
  message: string;
  data: CompanyProfile & { id: string };
};

export function personProfileCollectionsQueryOptions() {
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

export function personBasicProfileQueryOptions() {
  return queryOptions({
    queryKey: personBasicProfileQueryKey,
    queryFn: async () =>
      (await api.get<PersonBasicProfileResponse>("/me/profile/person/basic"))
        .data,
  });
}

export function personPerformanceQueryOptions() {
  return queryOptions({
    queryKey: personPerformanceQueryKey,
    queryFn: async () =>
      (
        await api.get<PersonPerformanceProfileResponse>(
          "/me/profile/person/performance",
        )
      ).data,
  });
}

export function jobProfileQueryOptions() {
  return queryOptions({
    queryKey: jobProfileQueryKey,
    queryFn: async () =>
      (await api.get<JobProfileResponse>("/me/profile/person/jobs")).data,
  });
}

export function positionProfileQueryOptions() {
  return queryOptions({
    queryKey: positionProfileQueryKey,
    queryFn: async () =>
      (
        await api.get<PositionProfileResponse>("/me/profile/person/positions")
      ).data,
  });
}

export function companyProfileQueryOptions(options?: { enabled?: boolean }) {
  return queryOptions({
    queryKey: companyProfileQueryKey,
    enabled: options?.enabled ?? true,
    queryFn: async () =>
      (await api.get<CompanyProfileResponse>("/company/profile")).data,
  });
}