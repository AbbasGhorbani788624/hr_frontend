export type OrgScope = "COMPANY" | "DEPARTMENT" | "POSITION" | "JOB" | "EMPLOYEE";

export type EntityProfileSummary = {
  id: string;
  version: number;
  status: string;
  contentSource?: "MANAGER" | "AI";
  createdAt?: string;
  activatedAt: string | null;
  approvedAt?: string | null;
};

export type GoalQualitativeCriterion = {
  id: string;
  title: string;
  description: string | null;
  achievementLevel: string;
  sortOrder: number;
};

export type GoalDefinition = {
  id: string;
  profileId: string;
  title: string;
  description: string | null;
  kpi?: string | null;
  measurementMethod: string | null;
  measurementType?: string | null;
  baselineValue?: string | number | null;
  targetValue: string | number | null;
  measurementDirection?: string | null;
  unit: string | null;
  weight: string | number | null;
  priority: number | null;
  sortOrder: number;
  dataSource?: string | null;
  dataSourceOther?: string | null;
  validFrom?: string | null;
  validTo?: string | null;
  measurementFrequency?: string | null;
  qualitativeCriteria?: GoalQualitativeCriterion[];
  source: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  approvedAt: string | null;
};

export type GoalAlignment = {
  id: string;
  fromDefinitionId: string;
  toDefinitionId: string;
  alignmentType: string;
  createdAt: string;
};

export type JunctionCompetencyLine = {
  id: string;
  competencyId: string;
  expectedLevelId?: string | null;
  requiredLevelId?: string | null;
  importance?: string | null;
  weight?: string | number | null;
  description?: string | null;
  assessmentMethod?: string | null;
  source?: "MANAGER" | "AI";
  status?: string;
};

export type OrgEntityOption = {
  id: string;
  label: string;
};