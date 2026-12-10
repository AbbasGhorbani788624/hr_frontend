import type { OrgScope } from "./types";

export function entityProfilesQueryKey(
  companyId: string,
  scope: OrgScope,
  entityId: string,
  contentSource: "MANAGER" | "AI" = "MANAGER",
) {
  return [
    "company",
    companyId,
    "entity-profiles",
    scope,
    entityId,
    contentSource,
  ] as const;
}

export function listProfilesParams(
  scope: OrgScope,
  entityId: string,
  contentSource: "MANAGER" | "AI" = "MANAGER",
) {
  const params: Record<string, string> = { scope, contentSource };
  switch (scope) {
    case "DEPARTMENT":
      params.departmentId = entityId;
      break;
    case "POSITION":
      params.positionId = entityId;
      break;
    case "JOB":
      params.jobId = entityId;
      break;
    case "EMPLOYEE":
      params.employeeId = entityId;
      break;
    case "COMPANY":
      break;
    default:
      break;
  }
  return params;
}

export function createProfileBody(scope: OrgScope, entityId: string) {
  const body: Record<string, string> = { scope };
  switch (scope) {
    case "DEPARTMENT":
      body.departmentId = entityId;
      break;
    case "POSITION":
      body.positionId = entityId;
      break;
    case "JOB":
      body.jobId = entityId;
      break;
    case "EMPLOYEE":
      body.employeeId = entityId;
      break;
    case "COMPANY":
      break;
    default:
      break;
  }
  return body;
}

export function levelFieldForScope(
  scope: OrgScope,
): "expectedLevelId" | "requiredLevelId" {
  return scope === "POSITION" || scope === "JOB"
    ? "requiredLevelId"
    : "expectedLevelId";
}

export function supportsImportanceWeight(scope: OrgScope) {
  return (
    scope === "COMPANY" ||
    scope === "DEPARTMENT" ||
    scope === "POSITION" ||
    scope === "JOB" ||
    scope === "EMPLOYEE"
  );
}