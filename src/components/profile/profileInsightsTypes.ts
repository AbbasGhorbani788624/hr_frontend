import type { OrgScope } from "../performance-competency/types";

export type ProfileResolutionGoal = {
  kind: string;
  data: {
    id: string;
    title: string;
    description: string | null;
    measurementMethod: string | null;
    targetValue: string | null;
    unit: string | null;
    weight: string | null;
    priority: string | null;
    sortOrder: number | null;
    source: string;
  };
  scope: OrgScope;
  ownerId?: string | null;
  relationshipType: string;
  source: string;
};

export type ProfileResolutionCompetency = {
  kind: string;
  scope: string;
  ownerId?: string | null;
  relationshipType: string;
  data: {
    competencyId: string;
    competencyName: string | null;
    levelId: string;
    importance?: string | null;
    weight?: string | null;
    status?: string;
  };
  provenance?: {
    mergeRule: string;
    finalLevelId?: string;
    finalLevelRank?: number;
    contributions: {
      scope: string;
      sourceEntity?: string;
      sourceEntityId?: string;
      levelRank?: number;
      importance?: string | null;
      weight?: string | null;
      relationshipType?: string;
    }[];
  };
};

export type AssignedProfileContentOwner = {
  scope: "DEPARTMENT" | "POSITION" | "JOB" | "EMPLOYEE";
  ownerId: string;
  ownerName: string;
  profileId: string | null;
  profileVersion: number | null;
  items: {
    id: string;
    title: string;
    description: string | null;
    measurementMethod?: string | null;
    targetValue?: string | null;
    unit?: string | null;
    weight?: string | null;
    priority?: number | null;
    sortOrder?: number;
    level?: { id: string; rank: number; title: string } | null;
    importance?: string | null;
    assessmentMethod?: string | null;
  }[];
};

export type AssignedProfileContentData = {
  asOfDate: string;
  department: {
    id: string;
    name: string;
    code: string | null;
    description: string | null;
    mission: string | null;
    process: string | null;
    supplementaryDescription: string | null;
    positions: { id: string; title: string; positionCode: string }[];
    people: {
      employeeId: string;
      name: string;
      position: { id: string; title: string; positionCode: string };
    }[];
    positionRelations: {
      id: string;
      parentPositionId: string;
      childPositionId: string;
      relationType: string;
      description: string | null;
    }[];
  } | null;
  goals: AssignedProfileContentOwner[];
  competencies: {
    source: "MANAGER" | "AI";
    owners: AssignedProfileContentOwner[];
  }[];
};

export type ProfileResolutionData = {
  context: {
    positionJobRequirementStatus: string;
    workDepartment: { name: string } | null;
    primaryPositionAssignment?: {
      position?: { title: string } | null;
    } | null;
    primaryJobAssignment?: {
      job?: { title: string } | null;
    } | null;
    company?: { name: string } | null;
  };
  goals: ProfileResolutionGoal[];
  competencies: ProfileResolutionCompetency[];
};

export type ProfileOrgSummaryData = {
  employee: {
    id: string;
    companyId?: string;
    name: string;
    employeeCode: string | null;
    employmentStatus: string;
  };
  org: {
    asOfDate: string;
    position: {
      positionTitle: string | null;
      workDepartmentName: string | null;
      structuralDepartmentName: string | null;
      assignmentTiming: string;
    } | null;
    job: {
      jobTitle: string | null;
      assignmentTiming: string;
    } | null;
    directManager: {
      parentPositionTitle: string | null;
      managerEmployee: { id: string; name: string } | null;
      reason: string | null;
    } | null;
    reportingChain: {
      positionTitle: string | null;
      occupantName: string | null;
    }[];
    directReports?: {
      positionId: string;
      positionTitle: string | null;
      occupantEmployeeId: string | null;
      occupantName: string | null;
      vacant: boolean;
      ambiguousOccupant: boolean;
    }[];
  };
};

export type ProfilePerspective = "personal" | "position" | "job";

export const expectationScopesByPerspective: Record<ProfilePerspective, OrgScope[]> = {
  personal: ["EMPLOYEE", "COMPANY"],
  position: ["POSITION", "DEPARTMENT", "COMPANY"],
  job: ["JOB", "COMPANY"],
};

export type ProfileExpectationFilter = ProfilePerspective | "all";

export function filterGoalsForPerspective(
  goals: ProfileResolutionGoal[],
  perspective: ProfileExpectationFilter,
): ProfileResolutionGoal[] {
  if (perspective === "all") {
    return goals;
  }
  const allowed = new Set(expectationScopesByPerspective[perspective]);
  return goals.filter((goal) => allowed.has(goal.scope));
}

export function filterCompetenciesForPerspective(
  rows: ProfileResolutionCompetency[],
  perspective: ProfileExpectationFilter,
): ProfileResolutionCompetency[] {
  if (perspective === "all") {
    return rows;
  }
  const allowed = new Set(expectationScopesByPerspective[perspective]);
  return rows.filter((row) => {
    const contributions = row.provenance?.contributions ?? [];
    if (contributions.some((c) => allowed.has(c.scope as OrgScope))) {
      return true;
    }
    return allowed.has(row.scope as OrgScope);
  });
}

/** Goals relevant to the job tab for a specific job assignment (JOB scope matches jobId). */
export function filterGoalsForJobAssignment(
  goals: ProfileResolutionGoal[],
  jobId: string,
): ProfileResolutionGoal[] {
  return filterGoalsForPerspective(goals, "job").filter((goal) => {
    if (goal.scope !== "JOB") {
      return true;
    }
    return goal.ownerId == null || goal.ownerId === jobId;
  });
}

/**
 * Effective competencies for job self-assessment on one assignment:
 * job perspective + JOB contributions tied to this jobId.
 */
/** Goals for one position assignment (POSITION scope matches positionId). */
export function filterGoalsForPositionAssignment(
  goals: ProfileResolutionGoal[],
  positionId: string,
): ProfileResolutionGoal[] {
  return filterGoalsForPerspective(goals, "position").filter((goal) => {
    if (goal.scope === "POSITION") {
      return goal.ownerId == null || goal.ownerId === positionId;
    }
    return true;
  });
}

export function filterCompetenciesForPositionAssignment(
  rows: ProfileResolutionCompetency[],
  positionId: string,
): ProfileResolutionCompetency[] {
  return filterCompetenciesForPerspective(rows, "position").filter((row) => {
    const contributions = row.provenance?.contributions ?? [];
    const hasPositionContribution = contributions.some(
      (c) =>
        (c.scope === "POSITION" && c.sourceEntityId === positionId) ||
        c.scope === "DEPARTMENT",
    );
    if (hasPositionContribution) {
      return true;
    }
    if (row.scope === "POSITION") {
      return row.ownerId == null || row.ownerId === positionId;
    }
    return (
      row.scope === "COMPANY" ||
      row.scope === "DEPARTMENT" ||
      contributions.some(
        (c) => c.scope === "COMPANY" || c.scope === "DEPARTMENT",
      )
    );
  });
}

export function filterCompetenciesForJobAssignment(
  rows: ProfileResolutionCompetency[],
  jobId: string,
): ProfileResolutionCompetency[] {
  return filterCompetenciesForPerspective(rows, "job").filter((row) => {
    const contributions = row.provenance?.contributions ?? [];
    const hasJobContributionForAssignment = contributions.some(
      (c) => c.scope === "JOB" && c.sourceEntityId === jobId,
    );
    if (hasJobContributionForAssignment) {
      return true;
    }
    if (row.scope === "JOB") {
      return row.ownerId == null || row.ownerId === jobId;
    }
    return row.scope === "COMPANY" || contributions.some((c) => c.scope === "COMPANY");
  });
}