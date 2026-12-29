import axios from "axios";
import { api } from "../lib/api";

type ApiEnvelope<T> = {
  success: true;
  data: T;
};

export type EvaluationCycleStatus =
  | "DRAFT"
  | "ACTIVE"
  | "COMPLETED";

export type EvaluationCycle = {
  id: string;
  companyId: string;
  cycleNumber: number;
  name: string;
  description: string | null;
  purpose: string | null;
  status: EvaluationCycleStatus;
  startDate: string;
  endDate: string;
  initialEndsAt: string | null;
  duringEndsAt: string | null;
  finalEndsAt: string | null;
  activatedAt: string | null;
  updatedAt: string;
  formTemplateByRelationship?: Record<string, string>;
  enabledRelationships?: EvaluationRelationship[];
  assignmentCount?: number;
  /** Batch summary on list cycles API (ACTIVE cycles only). */
  operationalSummary?: EvaluationCycleOperationalSummary | null;
};

export type EvaluationCycleOperationalSummary = {
  openAssignmentCount: number;
  terminalAssignmentCount: number;
  awaitingPublishCount: number;
  allPhaseDeadlinesPassed: boolean;
  allAssignmentsTerminal: boolean;
};

export type EvaluationAssignmentCloseReason =
  | "INITIAL_GOAL_AGREEMENT_EXPIRED"
  | "PHASE_TASKS_INCOMPLETE"
  | "ADMIN_CANCELLED"
  | "OTHER";

export type EvaluationPhaseDisplayStatus =
  | "PENDING"
  | "OPEN"
  | "COMPLETED"
  | "EXPIRED";

export type EvaluationPhaseTimelineItem = {
  id?: string;
  phase: "INITIAL" | "DURING" | "FINAL";
  status: EvaluationPhaseDisplayStatus;
  storeStatus?: string;
  opensAt: string | null;
  closesAt: string | null;
  closedAt: string | null;
  remainingMs: number | null;
  /** Next phase time reached but DB transition not applied yet (scheduler pending). */
  awaitingSchedule?: boolean;
  expiredReason: string | null;
};

export type EvaluationParticipationBucket =
  | "ACTIVE"
  | "COMPLETED"
  | "CLOSED";

/** Stored phase rows returned by `mapAssignment` when Prisma includes `phases`. */
export type EvaluationAssignmentPhase = {
  id: string;
  phase: "INITIAL" | "DURING" | "FINAL";
  status: string;
  opensAt: string;
  closesAt: string;
  closedAt: string | null;
};

export type EvaluationAssignment = {
  id: string;
  companyId?: string;
  cycleId: string;
  relationship:
    | "TOP_DOWN"
    | "BOTTOM_UP"
    | "PEER"
    | "INTERNAL_CUSTOMER"
    | "EXTERNAL_CUSTOMER"
    | null;
  status: string;
  closeReason?: EvaluationAssignmentCloseReason | null;
  closeReasonDetail?: string | null;
  closedAt?: string | null;
  currentPhase: "INITIAL" | "DURING" | "FINAL" | null;
  evaluateeEmployeeId: string;
  evaluatorEmployeeId: string | null;
  evaluatorExternalContactId: string | null;
  orgSnapshot?: { assignmentSource?: EvaluationAssignmentSource } | null;
  evaluatee?: { id: string; employeeCode: string | null; name: string | null };
  evaluatorEmployee?: {
    id: string;
    employeeCode: string | null;
    name: string | null;
  };
  evaluatorExternal?: {
    id: string;
    displayName: string;
    email: string | null;
  };
  goalsSubmittedForAgreementAt?: string | null;
  evaluateeGoalsApprovedAt?: string | null;
  evaluatorGoalsApprovedAt?: string | null;
  companyAdminGoalsApprovedAt?: string | null;
  /** Present when assignment payload includes phase rows (detail/list with phases include). */
  phases?: EvaluationAssignmentPhase[];
  /** Enriched on GET assignment and participation read paths. */
  phaseTimeline?: EvaluationPhaseTimelineItem[];
  phaseOverdue?: boolean;
  currentPhaseRemainingMs?: number | null;
  failedPhase?: "INITIAL" | "DURING" | "FINAL" | null;
  cycle?: EvaluationCycle;
};

export type EvaluationAssignmentSnapshot = {
  id: string;
  assignmentId: string;
  kind: "FINAL_EVALUATION" | "SELF_ASSESSMENT";
  formSource: "ADMIN_DEFINED" | "AI_GENERATED";
  templateId: string | null;
  templateVersion: number | null;
  schema: {
    title?: string;
    relationship?: string;
    questions?: EvaluationFormQuestion[];
  };
};

export type EvaluationAssignmentDetail = EvaluationAssignment & {
  finalFormSnapshot?: EvaluationAssignmentSnapshot | null;
};

export type EvaluationActivationReadiness = {
  cycleStatus: EvaluationCycleStatus;
  assignmentCount: number;
  missingRelationshipCount: number;
  missingEvaluatorCount: number;
  enabledRelationships?: EvaluationRelationship[];
  missingEnabledAssignmentRelationships?: EvaluationRelationship[];
  requiredRelationships: string[];
  templatesByRelationship: Record<
    string,
    {
      ready: boolean;
      templateId: string | null;
      templateTitle?: string | null;
      version: number | null;
      questionCount: number;
    }
  >;
  canActivate: boolean;
};

export type EvaluationEmployee = {
  id: string;
  employeeCode: string | null;
  employmentStatus: "ACTIVE" | "ON_LEAVE" | "TERMINATED";
  person: { firstName: string; lastName: string };
  orgContext?: {
    workDepartmentName: string | null;
    positionTitle: string | null;
    directManagerEmployeeId: string | null;
    directManagerName: string | null;
    directManagerReason: string | null;
  } | null;
};

export type EvaluationEmployeePage = {
  success: true;
  data: EvaluationEmployee[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type EvaluationRelationship =
  | "TOP_DOWN"
  | "BOTTOM_UP"
  | "PEER"
  | "INTERNAL_CUSTOMER"
  | "EXTERNAL_CUSTOMER";

export type EvaluationAssignmentSource =
  | "POSITION_MANAGER"
  | "POSITION_HIERARCHY"
  | "DEPARTMENT_MANAGER"
  | "UNIT_DELEGATED"
  | "MANUAL";

export type TopDownDepartmentScopeInput = {
  departmentId: string;
  includeDescendants: boolean;
};

export type EvaluationParticipantSelection = {
  relationship: EvaluationRelationship;
  departmentIds?: string[];
  employeeIds?: string[];
  includeDescendants?: boolean;
  topDownDepartmentScopes?: TopDownDepartmentScopeInput[];
  /** ارزیابی توسط کارکنان: علاوه بر مافوق مستقیم، همهٔ اعضای واحد مدیر واحد را ارزیابی کنند */
  bottomUpAllEvaluateUnitManager?: boolean;
  /** ارزیابی توسط مدیر: همهٔ کارکنان هر واحد توسط مدیر همان واحد ارزیابی شوند */
  topDownAllEvaluatedByUnitManager?: boolean;
  /** ارزیاب ثابت برای کارکنان واحدهای انتخاب‌شده (منبع UNIT_DELEGATED) */
  topDownDelegatedEvaluatorEmployeeId?: string;
  evaluatorEmployeeId?: string;
  externalContact?: {
    displayName: string;
    email: string;
    organization?: string;
    phone?: string;
  };
};

export type EvaluationAssignmentProposal = {
  evaluateeEmployeeId: string;
  evaluatorEmployeeId: string | null;
  evaluatee?: {
    id: string;
    employeeCode: string | null;
    name: string | null;
  } | null;
  evaluator?: {
    id: string;
    employeeCode: string | null;
    name: string | null;
  } | null;
  evaluatorExternalContactId?: string | null;
  source: EvaluationAssignmentSource;
  warningCode: string | null;
  evaluatorExternalContact?: {
    displayName: string;
    email: string;
    organization?: string;
    phone?: string;
  };
};

export type EvaluationAssignmentPreview = {
  relationship: EvaluationRelationship;
  assignments: EvaluationAssignmentProposal[];
  warnings: { code: string; count: number }[];
  summary: {
    evaluateeCount: number;
    uniqueEvaluatorCount: number;
    assignmentCount: number;
    validCount: number;
    incompleteCount: number;
  };
};

export type EvaluationDepartment = {
  id: string;
  name: string;
  parentId: string | null;
  managerPositionId: string | null;
  isSalesUnit: boolean;
  resolvedManager?: {
    managerEmployee: {
      id: string;
      firstName: string | null;
      lastName: string | null;
    } | null;
    ambiguous: boolean;
    status: string;
  };
};

export type EvaluationHealth = {
  companyId: string;
  module: string;
  implementationPhase: number;
  status: string;
  message: string;
};

export type SelfAssessmentDisplayStatus =
  | "NOT_STARTED"
  | "DRAFT"
  | "SUBMITTED"
  | "ANALYZED";

export type ParticipationGoalCounts = Partial<
  Record<EvaluationGoalStatus, number>
>;

/** Cartable metadata from participation workbench (no sensitive result body). */
export type DevelopmentPlanDisplayStatus =
  | "NOT_REQUESTED"
  | "GENERATING_NARRATIVE"
  | "NARRATIVE_READY"
  | "GENERATING_ACTIONS"
  | "ACTIONS_DRAFT"
  | "LOCKED"
  | "FAILED";

export type ParticipationCartableMeta = {
  goalCounts?: ParticipationGoalCounts;
  hasAiSuggestion?: boolean;
  finalFormStatus?: "DRAFT" | "SUBMITTED" | null;
  /** ISO timestamp; only when viewer is evaluatee and result is PUBLISHED. */
  resultPublishedAt?: string | null;
  /** Present only when a caller supplies result status; workbench currently omits it. */
  resultStatus?: "DRAFT" | "PUBLISHED" | null;
  developmentPlanStatus?: DevelopmentPlanDisplayStatus | null;
  developmentPlanHasOpenProgress?: boolean;
  developmentPlanActionsRequested?: boolean;
};

export type EvaluationParticipationAssignment = EvaluationAssignment &
  ParticipationCartableMeta & {
  participationRole: "EVALUATEE" | "EVALUATOR" | null;
  phaseOverdue: boolean;
  currentPhaseRemainingMs?: number | null;
  phaseTimeline?: EvaluationPhaseTimelineItem[];
  failedPhase?: "INITIAL" | "DURING" | "FINAL" | null;
  participationBucket?: EvaluationParticipationBucket;
  selfAssessmentDisplayStatus?: SelfAssessmentDisplayStatus;
  cycle?: EvaluationCycle;
  phases?: EvaluationAssignmentPhase[];
};

export type EvaluationParticipationSummary = {
  active: number;
  completed: number;
  closed: number;
};

export type EvaluationParticipationWorkbench = {
  generatedAt: string;
  employeeId: string;
  summary: EvaluationParticipationSummary;
  cycleContext: {
    activeCycle: EvaluationCycle | null;
    nextCycle: EvaluationCycle | null;
  };
  primaryEvaluateeAssignment: EvaluationParticipationAssignment | null;
  assignments: EvaluationParticipationAssignment[];
};

export type EvaluationCycleAssignmentOverview = {
  cycle: {
    id: string;
    name: string;
    cycleNumber: number;
    status: EvaluationCycleStatus;
    initialEndsAt?: string | null;
    duringEndsAt?: string | null;
    finalEndsAt?: string | null;
  };
  totals: {
    active: number;
    completed: number;
    closed: number;
    incomplete: number;
    assignmentCount: number;
  };
  operational?: EvaluationCycleOperationalSummary;
  stoppedByPhase: Record<string, number>;
  topStoppedPhase: string | null;
  closedAssignments: {
    assignmentId: string;
    evaluateeName: string | null;
    failedPhase: "INITIAL" | "DURING" | "FINAL" | null;
    closeReason: EvaluationAssignmentCloseReason | null;
    closeReasonDetail: string | null;
    closedAt: string | null;
    currentPhase: "INITIAL" | "DURING" | "FINAL" | null;
  }[];
};

export type EvaluationCycleInput = {
  name: string;
  description?: string;
  purpose?: string;
  startDate: string;
  endDate: string;
  initialEndsAt: string;
  duringEndsAt: string;
  finalEndsAt: string;
  formTemplateByRelationship?: Record<string, string>;
  enabledRelationships?: EvaluationRelationship[];
};

export type EvaluationFormRelationship =
  | "BOTTOM_UP"
  | "PEER"
  | "INTERNAL_CUSTOMER"
  | "EXTERNAL_CUSTOMER";

export type EvaluationFormQuestionType =
  | "TEXT"
  | "SINGLE_CHOICE"
  | "MULTIPLE_CHOICE"
  | "YES_NO"
  | "RATING_SCALE";

export type EvaluationFormQuestionConfig = {
  options?: (string | { id?: string; label: string })[];
  min?: number;
  max?: number;
  minLabel?: string;
  maxLabel?: string;
};

export type EvaluationFormQuestion = {
  id?: string;
  sortOrder?: number;
  questionType: EvaluationFormQuestionType;
  prompt: string;
  required: boolean;
  config: EvaluationFormQuestionConfig;
};

export type EvaluationFormQuestionInput = Omit<
  EvaluationFormQuestion,
  "id" | "sortOrder"
>;

export type EvaluationFormTemplate = {
  id: string;
  companyId: string;
  relationship: EvaluationFormRelationship | null;
  title: string;
  status: "DRAFT" | "PUBLISHED";
  version: number | null;
  sourceTemplateId: string | null;
  sourceTemplate: {
    id: string;
    title: string;
    version: number | null;
  } | null;
  publishedAt: string | null;
  createdAt: string;
  questionCount?: number;
  questions?: EvaluationFormQuestion[];
  usage: EvaluationFormTemplateUsage;
};

export type EvaluationFormTemplateUsage = {
  isUsed: boolean;
  cycleCount: number;
  assignmentCount: number;
  completedAssignmentCount: number;
  activeAssignmentCount: number;
  closedAssignmentCount: number;
};

export type EvaluationGoalStatus =
  | "DRAFT"
  | "PENDING_AGREEMENT"
  | "LOCKED";

export type EvaluationGoalRatingScale = {
  levels: {
    score: number;
    label: string;
    description: string;
  }[];
};

export type EvaluationGoal = {
  id: string;
  assignmentId: string;
  sortOrder: number;
  title: string;
  successCriteria: string;
  ratingScale: EvaluationGoalRatingScale;
  status: EvaluationGoalStatus;
  createdAt: string;
  updatedAt: string;
  revisions?: {
    id: string;
    revisionNo: number;
    source: string;
    aiRunId: string | null;
    snapshot: {
      title: string;
      successCriteria: string;
      ratingScale: EvaluationGoalRatingScale;
    };
    createdAt: string;
  }[];
};

export type EvaluationGoalInput = {
  id?: string;
  title: string;
  successCriteria: string;
  ratingScale: EvaluationGoalRatingScale;
};

export type EvaluationGoalsAgreementStatus = {
  assignmentId: string;
  goalsSubmittedForAgreementAt: string | null;
  goalsWorkflowStatus?:
    | "DRAFT"
    | "PENDING_APPROVAL"
    | "LOCKED"
    | "REJECTED_BY_EVALUATEE"
    | null;
  evaluateeGoalsApprovedAt: string | null;
  evaluateeGoalsApprovedByUserId?: string | null;
  evaluateeGoalsApprovalNote?: string | null;
  evaluatorGoalsApprovedAt: string | null;
  evaluatorGoalsApprovedByUserId?: string | null;
  companyAdminGoalsApprovedAt?: string | null;
  companyAdminGoalsApprovedByUserId?: string | null;
  evaluateeGoalsRejectedAt?: string | null;
  evaluateeGoalsRejectionReason?: string | null;
  goalsLockedAt?: string | null;
  goalsLockRevisionFingerprint?: string | null;
  hasAiSuggestion: boolean;
  goalCounts: Partial<Record<EvaluationGoalStatus, number>>;
  assignmentStatus: string;
  currentPhase: "INITIAL" | "DURING" | "FINAL" | null;
};

export type EvaluationSelfAssessmentAnalysis = {
  summary: string;
  strengths: string[];
  growthAreas: string[];
  goalAlignmentNotes: string;
};

export type EvaluationSelfAssessmentLastFormGeneration = {
  status: "FAILED" | "RUNNING";
  aiRunId: string;
  failedAt: string | null;
  errorCode: string | null;
  category: "NONE" | "USER" | "APP" | "AI_PROVIDER";
};

export type EvaluationSelfAssessment = {
  id?: string;
  assignmentId?: string;
  status?: "DRAFT" | "SUBMITTED" | "ANALYZED";
  displayStatus: SelfAssessmentDisplayStatus;
  lastFormGeneration?: EvaluationSelfAssessmentLastFormGeneration | null;
  responses?: Record<string, unknown>;
  submittedAt?: string | null;
  formSnapshotId?: string;
  aiRunId?: string | null;
  conversationId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  analysis?: EvaluationSelfAssessmentAnalysis | null;
  analysisError?: string | null;
  analysisPending?: boolean;
  analysisChatPending?: boolean;
  analysisChatPostError?: string | null;
  analysisChatPostedAt?: string | null;
  formSchema?: {
    title?: string;
    aiRunId?: string;
    promptVersion?: string;
    questions: EvaluationFormQuestion[];
  };
};

export type EvaluationSelfAssessmentSession = {
  conversationId: string;
  displayStatus: SelfAssessmentDisplayStatus;
  assessment: EvaluationSelfAssessment;
};

export type EvaluationFinalForm = {
  id: string;
  assignmentId: string;
  status: "DRAFT" | "SUBMITTED";
  responses: Record<string, unknown>;
  submittedAt: string | null;
  submittedByEmployeeId: string | null;
  submittedByExternalContactId: string | null;
  formSnapshotId: string;
  aiRunId: string | null;
  createdAt: string;
  updatedAt: string;
  formSchema?: {
    title?: string;
    relationship?: string;
    questions: EvaluationFormQuestion[];
  };
};

export type EvaluationExternalFinalFormResponse = {
  assignmentId: string;
  relationship: string;
  externalContact: {
    id: string;
    displayName: string;
  };
  finalForm: EvaluationFinalForm | null;
};

export type EvaluationExternalAccessGrant = {
  grantId: string;
  token: string;
  expiresAt: string;
  assignmentId: string;
  externalContactId: string;
};

export type EvaluationAnalysisAgentKind =
  | "FAIRNESS_REVIEW"
  | "COMPLETENESS_REVIEW"
  | "REALISM_REVIEW"
  | "SYNTHESIS_REPORT";

export type EvaluationAnalysisAgentStatus = {
  aiRunId: string;
  status: "RUNNING" | "COMPLETED" | "FAILED";
  error: string | null;
  hasReport: boolean;
  createdAt: string;
};

export type EvaluationAgentFinding = {
  title: string;
  detail: string;
  severity: "low" | "medium" | "high";
};

export type EvaluationAgentReport = {
  id: string;
  assignmentId: string;
  aiRunId: string;
  agentKind: EvaluationAnalysisAgentKind;
  report: {
    summary?: string;
    findings?: EvaluationAgentFinding[];
    recommendations?: string[];
    title?: string;
    executiveSummary?: string;
    strengths?: string[];
    developmentAreas?: string[];
    goalAlignmentNarrative?: string;
    overallNarrative?: string;
    reviewHighlights?: {
      fairness?: string;
      completeness?: string;
      realism?: string;
    };
  };
  createdAt: string;
  aiRun?: {
    id: string;
    status: "RUNNING" | "COMPLETED" | "FAILED";
    kind: EvaluationAnalysisAgentKind;
    error?: string;
  };
};

export type EvaluationAnalysis = {
  assignmentId: string;
  agents: Partial<
    Record<EvaluationAnalysisAgentKind, EvaluationAnalysisAgentStatus | null>
  >;
  reports: EvaluationAgentReport[];
};

export type EvaluationPublishedSnapshot = {
  version: number;
  relationship: string;
  title: string;
  executiveSummary: string;
  strengths: string[];
  developmentAreas: string[];
  goalAlignmentNarrative: string;
  overallNarrative: string;
  reviewHighlights: Record<string, unknown>;
};

export type EvaluationResult = {
  id: string;
  assignmentId: string;
  status: "DRAFT" | "PUBLISHED";
  draftSnapshot?: {
    synthesis?: {
      report?: EvaluationAgentReport["report"];
    };
  };
  publishedSnapshot?: EvaluationPublishedSnapshot | null;
  publishedAt: string | null;
  publishedById?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type EvaluationInteraction = {
  id: string;
  assignmentId: string;
  participantRole: "EVALUATEE" | "EVALUATOR";
  authorEmployeeId: string;
  createdAt: string;
  mine: boolean;
  rawContent?: string;
  processedContent?: string;
  publishedContent?: string;
  counterpartMessage?: string | null;
};

export type EvaluationInteractionsResponse = {
  viewerRole: "EVALUATEE" | "EVALUATOR";
  duringPhaseOpen: boolean;
  items: EvaluationInteraction[];
};

export type EvaluationEvidenceCategory =
  | "ACTIVITY"
  | "ACHIEVEMENT"
  | "OBSERVATION"
  | "OTHER";

export type EvaluationEvidence = {
  id: string;
  assignmentId: string;
  source: "EVALUATEE" | "EVALUATOR";
  category: EvaluationEvidenceCategory;
  title: string;
  description: string | null;
  fileId: string | null;
  authorEmployeeId: string;
  createdAt: string;
  updatedAt: string;
  file?: {
    id: string;
    fileName: string;
    mimeType: string;
    fileSize: number | string;
  } | null;
};

const companyPath = (companyId: string) =>
  `/companies/${encodeURIComponent(companyId)}`;

export async function getEvaluationHealth(companyId: string) {
  const { data } = await api.get<ApiEnvelope<EvaluationHealth>>(
    `${companyPath(companyId)}/evaluation/health`,
  );
  return data.data;
}

export async function getEvaluationParticipationAssignments(companyId: string) {
  const { data } = await api.get<
    ApiEnvelope<EvaluationParticipationAssignment[]>
  >(`${companyPath(companyId)}/evaluation/participation-assignments`);
  return data.data;
}

export async function getEvaluationParticipationWorkbench(companyId: string) {
  const { data } = await api.get<
    ApiEnvelope<EvaluationParticipationWorkbench>
  >(`${companyPath(companyId)}/evaluation/participation-workbench`);
  return data.data;
}

export type ParticipationAdminGoalApprovalsPayload = {
  generatedAt: string;
  items: EvaluationParticipationAssignment[];
};

export async function getParticipationAdminGoalApprovals(companyId: string) {
  const { data } = await api.get<
    ApiEnvelope<ParticipationAdminGoalApprovalsPayload>
  >(`${companyPath(companyId)}/evaluation/participation-admin-goal-approvals`);
  return data.data;
}

export type AdminGoalApprovalHistoryItem = {
  assignmentId: string;
  evaluateeName: string;
  cycleName: string;
  cycle: EvaluationCycle | null;
  approvedAt: string;
  goalCount: number;
  goals: Pick<
    EvaluationGoal,
    "id" | "sortOrder" | "title" | "status" | "successCriteria"
  >[];
};

export type AdminGoalApprovalHistoryPayload = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  items: AdminGoalApprovalHistoryItem[];
};

export async function getParticipationAdminGoalApprovalHistory(
  companyId: string,
  query: { search?: string; page?: number; pageSize?: number },
) {
  const { data } = await api.get<ApiEnvelope<AdminGoalApprovalHistoryPayload>>(
    `${companyPath(companyId)}/evaluation/participation-admin-goal-approval-history`,
    { params: query },
  );
  return data.data;
}

export async function getEvaluationCycleAssignmentOverview(
  companyId: string,
  cycleId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationCycleAssignmentOverview>>(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}/assignment-overview`,
  );
  return data.data;
}

export async function listEvaluationCycles(
  companyId: string,
  options?: {
    status?: EvaluationCycleStatus;
    search?: string;
  },
) {
  const status = options?.status;
  const search = options?.search?.trim();
  const params: { status?: EvaluationCycleStatus; search?: string } = {};
  if (status) {
    params.status = status;
  }
  if (search) {
    params.search = search;
  }
  const { data } = await api.get<ApiEnvelope<EvaluationCycle[]>>(
    `${companyPath(companyId)}/evaluation-cycles`,
    { params: Object.keys(params).length > 0 ? params : undefined },
  );
  return data.data;
}

export async function getEvaluationCycle(
  companyId: string,
  cycleId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationCycle>>(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}`,
  );
  return data.data;
}

export async function createEvaluationCycle(
  companyId: string,
  input: EvaluationCycleInput,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationCycle>>(
    `${companyPath(companyId)}/evaluation-cycles`,
    input,
  );
  return data.data;
}

export async function updateEvaluationCycle(
  companyId: string,
  cycleId: string,
  input: Partial<EvaluationCycleInput>,
) {
  const { data } = await api.patch<ApiEnvelope<EvaluationCycle>>(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}`,
    input,
  );
  return data.data;
}

export async function deleteEvaluationCycle(
  companyId: string,
  cycleId: string,
) {
  const { data } = await api.delete<
    ApiEnvelope<{ id: string; deletedAssignmentCount: number }>
  >(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}`,
  );
  return data.data;
}

export async function getEvaluationCycleReadiness(
  companyId: string,
  cycleId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationActivationReadiness>>(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}/activation-readiness`,
  );
  return data.data;
}

export async function syncEvaluationParticipants(
  companyId: string,
  cycleId: string,
  input:
    | EvaluationParticipantSelection
    | {
        relationship: EvaluationRelationship;
        assignments: {
          evaluateeEmployeeId: string;
          evaluatorEmployeeId?: string;
          source: EvaluationAssignmentSource;
          externalContact?: {
            displayName: string;
            email: string;
            organization?: string;
            phone?: string;
          };
        }[];
      },
) {
  const { data } = await api.post<
    ApiEnvelope<{
      addedCount: number;
      skippedExistingCount: number;
      skippedNoValidEvaluatorCount?: number;
      assignments: EvaluationAssignment[];
    }>
  >(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}/participants`,
    input,
  );
  return data.data;
}

export async function previewEvaluationParticipants(
  companyId: string,
  cycleId: string,
  input: EvaluationParticipantSelection,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationAssignmentPreview>>(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}/participants/preview`,
    input,
  );
  return data.data;
}

export async function previewEvaluationParticipantsDraft(
  companyId: string,
  input: EvaluationParticipantSelection & { startDate: string },
) {
  const { data } = await api.post<ApiEnvelope<EvaluationAssignmentPreview>>(
    `${companyPath(companyId)}/evaluation-participants/preview`,
    input,
  );
  return data.data;
}

export async function listEvaluationAssignments(
  companyId: string,
  cycleId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationAssignment[]>>(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}/assignments`,
  );
  return data.data;
}

export async function getEvaluationAssignment(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationAssignmentDetail>>(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}`,
  );
  return data.data;
}

export async function updateEvaluationAssignment(
  companyId: string,
  assignmentId: string,
  input: {
    relationship: NonNullable<EvaluationAssignment["relationship"]>;
    evaluatorEmployeeId: string | null;
  },
) {
  const { data } = await api.patch<ApiEnvelope<EvaluationAssignment>>(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}`,
    input,
  );
  return data.data;
}

export async function deleteEvaluationAssignment(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.delete<
    ApiEnvelope<{ deleted: boolean; assignmentId: string }>
  >(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}`,
  );
  return data.data;
}

export async function activateEvaluationCycle(
  companyId: string,
  cycleId: string,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationCycle>>(
    `${companyPath(companyId)}/evaluation-cycles/${encodeURIComponent(cycleId)}/activate`,
  );
  return data.data;
}

export async function listEvaluationDepartments(companyId: string) {
  const departments: EvaluationDepartment[] = [];
  let page = 1;
  let totalPages = 1;
  while (page <= totalPages) {
    const { data } = await api.get<
      ApiEnvelope<{
        items: EvaluationDepartment[];
        meta: { totalPages: number };
      }>
    >(`${companyPath(companyId)}/departments`, {
      params: {
        page,
        pageSize: 100,
        status: "ACTIVE",
        includeResolvedManager: true,
      },
    });
    departments.push(...data.data.items);
    totalPages = data.data.meta.totalPages;
    page += 1;
  }
  return departments;
}

export async function listEvaluationEmployees(
  companyId: string,
  page: number,
  search: string,
  workDepartmentScope?: string | string[],
) {
  const workDepartmentIds = Array.isArray(workDepartmentScope)
    ? workDepartmentScope
    : undefined;
  const workDepartmentId = Array.isArray(workDepartmentScope)
    ? undefined
    : workDepartmentScope;
  const { data } = await api.get<EvaluationEmployeePage>(
    `${companyPath(companyId)}/employees`,
    {
      params: {
        page,
        limit: 100,
        search: search || undefined,
        employmentStatus: "ACTIVE",
        workDepartmentId,
        workDepartmentIds,
        includeOrgContext: true,
      },
      paramsSerializer: { indexes: null },
    },
  );
  return data;
}

export async function listAllEvaluationEmployees(
  companyId: string,
  search: string,
  workDepartmentScope?: string | string[],
) {
  const firstPage = await listEvaluationEmployees(
    companyId,
    1,
    search,
    workDepartmentScope,
  );
  const remainingPages = await Promise.all(
    Array.from(
      { length: Math.max(0, firstPage.pagination.totalPages - 1) },
      (_, index) =>
        listEvaluationEmployees(
          companyId,
          index + 2,
          search,
          workDepartmentScope,
        ),
    ),
  );
  return {
    ...firstPage,
    data: [
      ...firstPage.data,
      ...remainingPages.flatMap((response) => response.data),
    ],
  };
}

export async function listEvaluationCompanyAdmins(companyId: string) {
  const { data } = await api.get<ApiEnvelope<EvaluationEmployee[]>>(
    `${companyPath(companyId)}/evaluation/company-admins`,
  );
  return data.data;
}

export async function listEligibleEvaluators(
  companyId: string,
  input: {
    evaluateeEmployeeId: string;
    relationship:
      | "TOP_DOWN"
      | "BOTTOM_UP"
      | "PEER"
      | "INTERNAL_CUSTOMER"
      | "EXTERNAL_CUSTOMER";
    startDate: string;
    search?: string;
    page?: number;
    limit?: number;
    departmentIds?: string[];
    currentEvaluatorId?: string;
    topDownAllEvaluatedByUnitManager?: boolean;
  },
) {
  const { data } = await api.get<
    ApiEnvelope<EvaluationEmployee[]> & {
      pagination?: EvaluationEmployeePage["pagination"];
    }
  >(`${companyPath(companyId)}/evaluation/eligible-evaluators`, {
    params: {
      evaluateeEmployeeId: input.evaluateeEmployeeId,
      relationship: input.relationship,
      startDate: input.startDate,
      search: input.search?.trim() || undefined,
      page: input.page ?? 1,
      limit: input.limit ?? 50,
      departmentIds:
        input.departmentIds && input.departmentIds.length > 0
          ? input.departmentIds
          : undefined,
      currentEvaluatorId: input.currentEvaluatorId?.trim() || undefined,
      topDownAllEvaluatedByUnitManager:
        input.topDownAllEvaluatedByUnitManager === true ? true : undefined,
    },
    paramsSerializer: { indexes: null },
  });
  return {
    data: data.data ?? [],
    pagination: data.pagination ?? {
      page: 1,
      limit: 50,
      total: data.data?.length ?? 0,
      totalPages: 1,
    },
  };
}

export type EvaluationFormTemplateListPage = {
  items: EvaluationFormTemplate[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type EvaluationFormTemplatePickerItem = {
  id: string;
  title: string;
  status: "PUBLISHED";
  relationship: EvaluationFormRelationship | null;
  updatedAt: string;
  questionCount: number;
};

export async function listEvaluationFormTemplates(
  companyId: string,
  params?: {
    relationship?: EvaluationFormRelationship;
    status?: EvaluationFormTemplate["status"];
    q?: string;
    page?: number;
    pageSize?: number;
  },
) {
  const { data } = await api.get<ApiEnvelope<EvaluationFormTemplateListPage>>(
    `${companyPath(companyId)}/evaluation-form-templates`,
    { params },
  );
  return data.data;
}

export async function pickEvaluationFormTemplates(
  companyId: string,
  params?: { q?: string; limit?: number },
) {
  const { data } = await api.get<
    ApiEnvelope<EvaluationFormTemplatePickerItem[]>
  >(`${companyPath(companyId)}/evaluation-form-templates/picker`, { params });
  return data.data;
}

export async function getEvaluationFormTemplate(
  companyId: string,
  templateId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationFormTemplate>>(
    `${companyPath(companyId)}/evaluation-form-templates/${encodeURIComponent(templateId)}`,
  );
  return data.data;
}

export async function createEvaluationFormTemplate(
  companyId: string,
  input: { title: string; relationship?: EvaluationFormRelationship },
) {
  const { data } = await api.post<ApiEnvelope<EvaluationFormTemplate>>(
    `${companyPath(companyId)}/evaluation-form-templates`,
    input,
  );
  return data.data;
}

export async function getEvaluationFormTemplateUsage(
  companyId: string,
  templateId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationFormTemplateUsage>>(
    `${companyPath(companyId)}/evaluation-form-templates/${encodeURIComponent(templateId)}/usage`,
  );
  return data.data;
}

export async function updateEvaluationFormTemplate(
  companyId: string,
  templateId: string,
  input: { title: string },
) {
  const { data } = await api.patch<ApiEnvelope<EvaluationFormTemplate>>(
    `${companyPath(companyId)}/evaluation-form-templates/${encodeURIComponent(templateId)}`,
    input,
  );
  return data.data;
}

export async function deleteEvaluationFormTemplate(
  companyId: string,
  templateId: string,
) {
  const { data } = await api.delete<
    ApiEnvelope<{ id: string; deleted: boolean }>
  >(
    `${companyPath(companyId)}/evaluation-form-templates/${encodeURIComponent(templateId)}`,
  );
  return data.data;
}

export async function replaceEvaluationFormQuestions(
  companyId: string,
  templateId: string,
  questions: EvaluationFormQuestionInput[],
) {
  const { data } = await api.put<ApiEnvelope<EvaluationFormTemplate>>(
    `${companyPath(companyId)}/evaluation-form-templates/${encodeURIComponent(templateId)}/questions`,
    { questions },
  );
  return data.data;
}

export async function publishEvaluationFormTemplate(
  companyId: string,
  templateId: string,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationFormTemplate>>(
    `${companyPath(companyId)}/evaluation-form-templates/${encodeURIComponent(templateId)}/publish`,
  );
  return data.data;
}

const assignmentPath = (companyId: string, assignmentId: string) =>
  `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}`;

export async function listEvaluationGoals(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationGoal[]>>(
    `${assignmentPath(companyId, assignmentId)}/goals`,
  );
  return data.data;
}

export async function getEvaluationGoalsAgreementStatus(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationGoalsAgreementStatus>>(
    `${assignmentPath(companyId, assignmentId)}/goals/agreement-status`,
  );
  return data.data;
}

export async function suggestEvaluationGoals(
  companyId: string,
  assignmentId: string,
  input: { userPrompt?: string; goalCount?: number },
) {
  const { data } = await api.post<
    ApiEnvelope<{ aiRunId: string; goals: EvaluationGoal[] }>
  >(`${assignmentPath(companyId, assignmentId)}/goals/suggest-ai`, input);
  return data.data;
}

export async function replaceEvaluationGoals(
  companyId: string,
  assignmentId: string,
  goals: EvaluationGoalInput[],
) {
  const { data } = await api.put<ApiEnvelope<EvaluationGoal[]>>(
    `${assignmentPath(companyId, assignmentId)}/goals`,
    { goals },
  );
  return data.data;
}

export async function submitEvaluationGoalsForAgreement(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.post<
    ApiEnvelope<{ submittedAt: string; goals: EvaluationGoal[] }>
  >(`${assignmentPath(companyId, assignmentId)}/goals/submit-for-agreement`);
  return data.data;
}

export async function approveEvaluationGoals(
  companyId: string,
  assignmentId: string,
  input?: { note?: string },
) {
  const note = input?.note?.trim();
  const { data } = await api.post<
    ApiEnvelope<EvaluationGoalsAgreementStatus & { locked: boolean }>
  >(
    `${assignmentPath(companyId, assignmentId)}/goals/approve`,
    note ? { note } : {},
  );
  return data.data;
}

export async function getEvaluationSelfAssessment(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationSelfAssessment>>(
    `${assignmentPath(companyId, assignmentId)}/self-assessment`,
  );
  return data.data;
}

export async function generateEvaluationSelfAssessment(
  companyId: string,
  assignmentId: string,
  input: { userPrompt?: string },
) {
  const { data } = await api.post<ApiEnvelope<EvaluationSelfAssessment>>(
    `${assignmentPath(companyId, assignmentId)}/self-assessment/generate`,
    input,
  );
  return data.data;
}

export async function patchEvaluationSelfAssessmentResponses(
  companyId: string,
  assignmentId: string,
  responses: Record<string, unknown>,
) {
  const { data } = await api.patch<ApiEnvelope<EvaluationSelfAssessment>>(
    `${assignmentPath(companyId, assignmentId)}/self-assessment/responses`,
    { responses },
  );
  return data.data;
}

export async function submitEvaluationSelfAssessment(
  companyId: string,
  assignmentId: string,
  responses?: Record<string, unknown>,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationSelfAssessment>>(
    `${assignmentPath(companyId, assignmentId)}/self-assessment/submit`,
    responses ? { responses } : {},
  );
  return data.data;
}

export async function startEvaluationSelfAssessmentSession(
  companyId: string,
  assignmentId: string,
  input?: { userPrompt?: string },
) {
  const { data } = await api.post<ApiEnvelope<EvaluationSelfAssessmentSession>>(
    `${assignmentPath(companyId, assignmentId)}/self-assessment/session`,
    input ?? {},
  );
  return data.data;
}

export async function retryEvaluationSelfAssessmentAnalysis(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationSelfAssessment>>(
    `${assignmentPath(companyId, assignmentId)}/self-assessment/retry-analysis`,
    {},
  );
  return data.data;
}

export type EvaluationAssignmentAiParticipant = {
  employeeId: string;
  name: string | null;
};

export type EvaluationAssignmentAiConversation = {
  conversationId: string;
  createdAt: string;
  participants: {
    evaluatee: EvaluationAssignmentAiParticipant;
    evaluator: EvaluationAssignmentAiParticipant | null;
  };
  selfAssessmentDisplayStatus?: SelfAssessmentDisplayStatus;
};

export type EvaluationAssignmentAiMessage = {
  id: string;
  conversationId: string;
  senderRole: "EVALUATEE" | "EVALUATOR" | "AI";
  senderUserId: string | null;
  senderName: string | null;
  content: string;
  responseBlocks?: unknown;
  aiResponse?: unknown;
  aiGeneration?: {
    model?: string | null;
    usage?: Record<string, unknown> | null;
    schemaVersion?: string | null;
    packedAt?: string | null;
  } | null;
  humanMessageId?: string | null;
  /** پیام انسانی مرتبط وقتی پاسخ AI خطای provider است (حتی اگر پیام در timeline مخفی باشد) */
  providerErrorForRole?: "EVALUATEE" | "EVALUATOR" | null;
  providerErrorForSenderName?: string | null;
  createdAt: string;
};

export type EvaluationAssignmentAiMessagesPage = {
  conversationId: string;
  items: EvaluationAssignmentAiMessage[];
  /** Legacy forward pagination */
  nextCursor: string | null;
  /** Older messages when listing newest-first (`before` cursor) */
  olderCursor?: string | null;
};

export async function getEvaluationAssignmentAiConversation(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationAssignmentAiConversation>>(
    `${assignmentPath(companyId, assignmentId)}/ai-conversation`,
  );
  return data.data;
}

export async function listEvaluationAssignmentAiMessages(
  companyId: string,
  assignmentId: string,
  query?: { limit?: number; cursor?: string; before?: string },
) {
  const { data } = await api.get<ApiEnvelope<EvaluationAssignmentAiMessagesPage>>(
    `${assignmentPath(companyId, assignmentId)}/ai-conversation/messages`,
    { params: query },
  );
  return data.data;
}

export type EvaluationAssignmentAiMessagePostResult = {
  humanMessage: EvaluationAssignmentAiMessage;
  aiMessage: EvaluationAssignmentAiMessage | null;
  providerError: boolean;
  outcome: import("./evaluationAssignmentAiOutcome").AssignmentAiOutcome;
  errorCategory: import("./evaluationAssignmentAiOutcome").AssignmentAiErrorCategory;
  errorCode: string | null;
  aiRunId: string | null;
  humanMessageId: string | null;
};

export async function postEvaluationAssignmentAiMessage(
  companyId: string,
  assignmentId: string,
  body: {
    content: string;
    goalChatContext?: {
      goalId: string;
      criterionKind: "SUCCESS" | "LEVEL";
      levelScore?: number;
    };
    retryHumanMessageId?: string;
    replyToAiMessageId?: string;
  },
) {
  const { logEvalFinalFormIo, previewEvalFinalFormText } = await import(
    "./evaluationFinalFormIoDebug"
  );
  logEvalFinalFormIo("POST ai-conversation/messages request", {
    companyId,
    assignmentId,
    contentPreview: previewEvalFinalFormText(body.content, 400),
    contentLength: body.content?.length ?? 0,
    retryHumanMessageId: body.retryHumanMessageId ?? null,
    replyToAiMessageId: body.replyToAiMessageId ?? null,
  });
  const { data } = await api.post<ApiEnvelope<EvaluationAssignmentAiMessagePostResult>>(
    `${assignmentPath(companyId, assignmentId)}/ai-conversation/messages`,
    body,
  );
  logEvalFinalFormIo("POST ai-conversation/messages response", {
    companyId,
    assignmentId,
    providerError: data.data.providerError ?? false,
    humanMessageId: data.data.humanMessage?.id,
    aiMessageId: data.data.aiMessage?.id,
    aiContentPreview: previewEvalFinalFormText(
      data.data.aiMessage?.content,
      240,
    ),
    aiHasFormBlock: Boolean(
      (
        data.data.aiMessage?.aiResponse as
          | { blocks?: { type?: string }[] }
          | undefined
      )?.blocks?.some((block) => block?.type === "form"),
    ),
  });
  return data.data;
}

export async function listEvaluationInteractions(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationInteractionsResponse>>(
    `${assignmentPath(companyId, assignmentId)}/interactions`,
  );
  return data.data;
}

export async function createEvaluationInteraction(
  companyId: string,
  assignmentId: string,
  rawContent: string,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationInteraction>>(
    `${assignmentPath(companyId, assignmentId)}/interactions`,
    { rawContent },
  );
  return data.data;
}

export async function listEvaluationEvidence(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationEvidence[]>>(
    `${assignmentPath(companyId, assignmentId)}/evidence`,
  );
  return data.data;
}

export async function createEvaluationEvidence(
  companyId: string,
  assignmentId: string,
  input: {
    title: string;
    description?: string;
    category: EvaluationEvidenceCategory;
    fileId?: string;
  },
) {
  const { data } = await api.post<ApiEnvelope<EvaluationEvidence>>(
    `${assignmentPath(companyId, assignmentId)}/evidence`,
    input,
  );
  return data.data;
}

export async function updateEvaluationEvidence(
  companyId: string,
  assignmentId: string,
  evidenceId: string,
  input: {
    title?: string;
    description?: string | null;
    category?: EvaluationEvidenceCategory;
    fileId?: string | null;
  },
) {
  const { data } = await api.patch<ApiEnvelope<EvaluationEvidence>>(
    `${assignmentPath(companyId, assignmentId)}/evidence/${encodeURIComponent(evidenceId)}`,
    input,
  );
  return data.data;
}

export async function getEvaluationFinalForm(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationFinalForm | null>>(
    `${assignmentPath(companyId, assignmentId)}/final-form`,
  );
  const { logEvalFinalFormIo } = await import("./evaluationFinalFormIoDebug");
  logEvalFinalFormIo("GET final-form response", {
    companyId,
    assignmentId,
    form: data.data
      ? {
          id: data.data.id,
          status: data.data.status,
          questionCount: data.data.formSchema?.questions?.length ?? 0,
          title: data.data.formSchema?.title,
        }
      : null,
  });
  return data.data;
}

export async function generateEvaluationFinalForm(
  companyId: string,
  assignmentId: string,
  input: { userPrompt?: string },
) {
  const { data } = await api.post<ApiEnvelope<EvaluationFinalForm>>(
    `${assignmentPath(companyId, assignmentId)}/final-form/generate`,
    input,
  );
  return data.data;
}

export async function prepareEvaluationFinalForm(
  companyId: string,
  assignmentId: string,
) {
  const { logEvalFinalFormIo } = await import("./evaluationFinalFormIoDebug");
  logEvalFinalFormIo("POST final-form/prepare request", {
    companyId,
    assignmentId,
  });
  const { data } = await api.post<ApiEnvelope<EvaluationFinalForm>>(
    `${assignmentPath(companyId, assignmentId)}/final-form/prepare`,
  );
  logEvalFinalFormIo("POST final-form/prepare response", {
    companyId,
    assignmentId,
    form: {
      id: data.data.id,
      status: data.data.status,
      questionCount: data.data.formSchema?.questions?.length ?? 0,
      title: data.data.formSchema?.title,
    },
  });
  return data.data;
}

export async function bootstrapEvaluationFinalForm(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.post<
    ApiEnvelope<{
      skipped: boolean;
      reason?: string;
      formResponseId?: string;
      snapshotId?: string;
      externalAccess?: unknown;
    }>
  >(`${assignmentPath(companyId, assignmentId)}/final-form/bootstrap`);
  return data.data;
}

export async function patchEvaluationFinalFormResponses(
  companyId: string,
  assignmentId: string,
  responses: Record<string, unknown>,
) {
  const { data } = await api.patch<ApiEnvelope<EvaluationFinalForm>>(
    `${assignmentPath(companyId, assignmentId)}/final-form/responses`,
    { responses },
  );
  return data.data;
}

export async function submitEvaluationFinalForm(
  companyId: string,
  assignmentId: string,
  responses?: Record<string, unknown>,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationFinalForm>>(
    `${assignmentPath(companyId, assignmentId)}/final-form/submit`,
    responses ? { responses } : {},
  );
  return data.data;
}

/** اگر تحلیل نهایی آماده است ولی پیام چت نیامده، تحویل idempotent به گفتگو. */
export async function syncEvaluationFinalAnalysisChat(
  companyId: string,
  assignmentId: string,
  options?: { forceRetry?: boolean },
) {
  const { data } = await api.post<
    ApiEnvelope<{ phase: string; messageId?: string | null }>
  >(
    `${assignmentPath(companyId, assignmentId)}/final-form/sync-analysis-chat`,
    options?.forceRetry ? { forceRetry: true } : {},
  );
  return data.data;
}

export async function issueEvaluationExternalAccess(
  companyId: string,
  assignmentId: string,
  input: { expiresAt?: string; revokeExisting?: boolean } = {},
) {
  const { data } = await api.post<ApiEnvelope<EvaluationExternalAccessGrant>>(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}/external-access`,
    input,
  );
  return data.data;
}

export async function revokeEvaluationExternalAccess(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.post<
    ApiEnvelope<{ revokedCount: number }>
  >(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}/external-access/revoke`,
  );
  return data.data;
}

const externalApiBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000"
).replace(/\/+$/, "");

const externalEvaluationApi = axios.create({
  baseURL: `${externalApiBaseUrl}/api/evaluation/external`,
  withCredentials: false,
});

export async function getExternalEvaluationFinalForm(
  assignmentId: string,
  token: string,
) {
  const { data } = await externalEvaluationApi.get<
    ApiEnvelope<EvaluationExternalFinalFormResponse>
  >(`/assignments/${encodeURIComponent(assignmentId)}/final-form`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data.data;
}

export async function patchExternalEvaluationFinalForm(
  assignmentId: string,
  token: string,
  responses: Record<string, unknown>,
) {
  const { data } = await externalEvaluationApi.patch<
    ApiEnvelope<{
      assignmentId: string;
      externalContactId: string;
      grantId: string;
      finalForm: EvaluationFinalForm;
    }>
  >(
    `/assignments/${encodeURIComponent(assignmentId)}/final-form/responses`,
    { responses },
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return data.data;
}

export async function submitExternalEvaluationFinalForm(
  assignmentId: string,
  token: string,
  responses?: Record<string, unknown>,
) {
  const { data } = await externalEvaluationApi.post<
    ApiEnvelope<{
      assignmentId: string;
      externalContactId: string;
      finalForm: EvaluationFinalForm;
    }>
  >(
    `/assignments/${encodeURIComponent(assignmentId)}/final-form/submit`,
    responses ? { responses } : {},
    { headers: { Authorization: `Bearer ${token}` } },
  );
  return data.data;
}

export async function runEvaluationAnalysis(
  companyId: string,
  assignmentId: string,
  forceRetry = false,
) {
  const { data } = await api.post<
    ApiEnvelope<{
      assignmentId: string;
      resultId: string;
      reviews: unknown;
      synthesis: unknown;
    }>
  >(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}/analysis/run`,
    { forceRetry },
  );
  return data.data;
}

export async function getEvaluationAnalysis(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationAnalysis>>(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}/analysis`,
  );
  return data.data;
}

export async function getEvaluationResult(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.get<ApiEnvelope<EvaluationResult | null>>(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}/result`,
  );
  return data.data;
}

export async function publishEvaluationResult(
  companyId: string,
  assignmentId: string,
) {
  const { data } = await api.post<ApiEnvelope<EvaluationResult>>(
    `${companyPath(companyId)}/evaluation-assignments/${encodeURIComponent(assignmentId)}/result/publish`,
  );
  return data.data;
}

