import type { ProfileOrgSummaryData } from "./profileInsightsTypes";

export type OrgPlacementManagerHop = {
  hop: number;
  isDirectManager: boolean;
  positionId: string | null;
  positionTitle: string | null;
  departmentName: string | null;
  occupantName: string | null;
  occupantEmployeeId: string | null;
  vacantReason: string | null;
};

export type OrgPlacementSubordinateNode = {
  positionId: string;
  positionTitle: string | null;
  occupantEmployeeId: string | null;
  occupantName: string | null;
  vacant: boolean;
  ambiguousOccupant: boolean;
  relation: "DIRECT" | "INDIRECT";
  children: OrgPlacementSubordinateNode[];
};

export type OrgPlacementDepartmentNode = {
  id: string;
  name: string;
  code: string | null;
  organizationalLevelTitle?: string | null;
};

export type OrgPlacementData = {
  company: { id: string; name: string } | null;
  employee: {
    id: string;
    name: string;
    employeeCode: string | null;
  } | null;
  asOfDate: string;
  myPositionId: string | null;
  org: ProfileOrgSummaryData["org"];
  managerChain: OrgPlacementManagerHop[];
  subordinateTree: OrgPlacementSubordinateNode[];
  subordinateTreeMeta?: { maxDepth: number };
  department: {
    currentDepartmentId: string;
    pathToRoot: OrgPlacementDepartmentNode[];
    siblingDepartments: OrgPlacementDepartmentNode[];
    childDepartments: OrgPlacementDepartmentNode[];
  } | null;
  positionJobLink: {
    positionId: string;
    positionTitle: string | null;
    jobId: string | null;
    jobTitle: string | null;
    linkStatus: string;
    linkId: string | null;
    effectiveFrom: string | null;
    effectiveTo: string | null;
  } | null;
};