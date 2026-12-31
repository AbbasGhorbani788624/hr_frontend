import type { EvaluationCycle } from "../evaluation/api";

export type ManagementIndicatorValue = {
  configured: boolean;
  percent: number | null;
};

export type TenantHomeOnboardingFocusItem = {
  id: string;
  titleFa: string;
  descriptionFa: string;
  to: string;
  priority: number;
  count?: number;
};

export type TenantHomeOverview = {
  generatedAt: string;
  dashboardMode: "onboarding" | "operational";
  onboardingFocus: TenantHomeOnboardingFocusItem[];
  welcome: {
    managerDisplayName: string;
    companyName: string;
    companyId: string;
    dateIso: string;
    roleLabelFa: string;
  };
  managementIndicators: {
    sectionTitleFa: string;
    sectionSubtitleFa: string;
    person: ManagementIndicatorValue;
    unit: ManagementIndicatorValue;
    organization: ManagementIndicatorValue;
  };
  actions: {
    incompleteOrgPlacements: number;
    activeEmployees: number;
    pendingGoalApprovals: number;
    structureVersionsInWorkflow: number;
    structureVersionsProposed: number;
    notificationsUnread: number;
    notificationsActionRequired: number;
  };
  performanceCycle: {
    cycle: EvaluationCycle;
    totals: {
      active: number;
      completed: number;
      closed: number;
      incomplete: number;
      assignmentCount: number;
    };
    operational: {
      openAssignmentCount?: number;
      awaitingPublishCount?: number;
      allPhaseDeadlinesPassed?: boolean;
      allAssignmentsTerminal?: boolean;
      headlineFa?: string;
    } | null;
    progressPercent: number;
  } | null;
  orgHealth: {
    stats: Record<string, number>;
    highlights: {
      departmentCount: number;
      positionCount: number;
      vacantPositions: number;
      departmentsWithoutManager: number;
      departmentsWithVacantManagerSeat: number;
      positionsWithoutJobLink: number;
    };
  };
  evaluationTotals: {
    selfAssessmentsSubmitted: number;
    finalResultsPublished: number;
    developmentActionItems: number;
    scopeLabel: string;
  };
  stoppedEvaluations: TenantHomeStoppedEvaluationsSummary;
  topManagersByEvaluationCompletion: TenantHomeTopManagerPerformance[];
};

export type TenantHomeStoppedEvaluationsSummary = {
  count: number;
  cycleId: string | null;
  cycleName: string | null;
  cycleNumber: number | null;
};

export type TenantHomeTopManagerPerformance = {
  managerEmployeeId: string;
  managerName: string;
  departmentId: string;
  departmentName: string;
  total: number;
  completed: number;
  closed: number;
  completionRate: number;
  score: number;
};

export type StoppedEvaluationAssignmentRow = {
  assignmentId: string;
  cycleName: string;
  evaluateeName: string;
  evaluatorName: string;
  stoppedPhase: string;
  closeReason: string | null;
  closeReasonDetail: string | null;
  closedAt: string | null;
};

export type StoppedEvaluationAssignmentsPage = {
  cycle: {
    id: string;
    name: string;
    cycleNumber: number;
  } | null;
  items: StoppedEvaluationAssignmentRow[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

/** @deprecated Use managementIndicators — kept for gradual migration */
export type LegacyAlignmentIndices = {
  personPercent: number;
  unitPercent: number;
  organizationPercent: number;
};