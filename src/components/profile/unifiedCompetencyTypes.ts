export type UnifiedCompetencyLevel = {
  levelId: string;
  rank: number;
  title: string | null;
};

export type UnifiedCompetencySource = {
  scope: string;
  scopeLabel: string;
  levelRank: number | null;
  importance: string | null;
  weight: string | null;
  sourceEntityId: string | null;
};

export type UnifiedCompetencyRow = {
  competencyId: string;
  competencyName: string | null;
  categoryName: string | null;
  competencyType: string | null;
  importance: string | null;
  expected: {
    rank: number;
    title: string | null;
    mergeRule: string | null;
    sources: UnifiedCompetencySource[];
  } | null;
  self: UnifiedCompetencyLevel | null;
  selfEvidence: string | null;
  manager: UnifiedCompetencyLevel | null;
  managerEvidence: string | null;
  managerAssessmentDate: string | null;
  managerAssessorName: string | null;
  gaps: {
    selfMinusExpected: number | null;
    managerMinusExpected: number | null;
  };
  inOrgExpectations: boolean;
};

export type UnifiedCompetencyAssessmentData = {
  asOfDate: string;
  employeeId: string;
  companyId: string;
  rows: UnifiedCompetencyRow[];
};