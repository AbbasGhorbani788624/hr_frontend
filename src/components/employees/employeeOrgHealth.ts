export type EmployeeOrgContextForHealth = {
  workDepartmentName: string | null;
  positionTitle: string | null;
  jobTitle: string | null;
  positionAssignmentTiming: string;
  jobAssignmentTiming: string;
};

export type OrgHealthLevel = "complete" | "partial" | "minimal";

export function getEmployeeOrgHealth(
  orgContext: EmployeeOrgContextForHealth | null | undefined,
): { level: OrgHealthLevel; label: string } {
  if (!orgContext) {
    return { level: "minimal", label: "بدون داده سازمانی" };
  }

  const hasActivePosition = orgContext.positionAssignmentTiming === "ACTIVE";
  const hasActiveJob = orgContext.jobAssignmentTiming === "ACTIVE";
  const hasDepartment = Boolean(orgContext.workDepartmentName);
  const hasPositionTitle = Boolean(orgContext.positionTitle);
  const hasJobTitle = Boolean(orgContext.jobTitle);

  if (
    hasActivePosition &&
    hasActiveJob &&
    hasDepartment &&
    hasPositionTitle &&
    hasJobTitle
  ) {
    return { level: "complete", label: "انتساب کامل" };
  }

  if (hasActivePosition || hasActiveJob || hasPositionTitle || hasJobTitle) {
    return { level: "partial", label: "نیازمند تکمیل انتساب" };
  }

  return { level: "minimal", label: "بدون انتساب فعال" };
}