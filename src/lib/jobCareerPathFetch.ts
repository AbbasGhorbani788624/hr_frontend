import { api } from "./api";

export type JobCareerPathType = "VERTICAL" | "HORIZONTAL" | "TRANSITION";

export type JobCareerPathRecord = {
  id: string;
  fromJobId: string;
  toJobId: string;
  pathType: JobCareerPathType;
  description: string | null;
  transitionConditions: string | null;
  status: "ACTIVE" | "INACTIVE";
  fromJob: { id: string; title: string; code: string | null; status: string };
  toJob: { id: string; title: string; code: string | null; status: string };
};

export async function fetchJobCareerPaths(params?: {
  status?: "ACTIVE" | "INACTIVE";
  fromJobId?: string;
  toJobId?: string;
  pathType?: JobCareerPathType;
}) {
  const res = await api.get<{ success: true; data: JobCareerPathRecord[] }>(
    "/company/job-career-paths",
    { params },
  );
  return res.data.data;
}

export async function fetchAllowedTargetJobIds(fromJobId: string) {
  const paths = await fetchJobCareerPaths({
    fromJobId,
    status: "ACTIVE",
  });
  return new Set(paths.map((path) => path.toJobId));
}