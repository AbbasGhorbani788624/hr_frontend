export type OrgStructureVersionMeta = {
  id: string;
  companyId: string;
  versionNumber: number;
  title: string;
  description: string | null;
  status: string;
  source: string;
  captureAsOfDate: string;
  validFrom: string | null;
  validTo: string | null;
  resolutionReference: string | null;
  approvalNote: string | null;
  createdAt: string;
  createdById: string;
  createdByName: string | null;
  approvedAt: string | null;
  approvedById: string | null;
  approvedByName: string | null;
  publishedAt: string | null;
  operationalAppliedAt: string | null;
  baseVersionId: string | null;
  isOperationalForCompany?: boolean;
  isLatestPublishedForCompany?: boolean;
  isPendingOperationalActivation?: boolean;
  /** @deprecated از isOperationalForCompany استفاده کنید */
  isCurrentForCompany?: boolean;
};

export type OrgStructureRestoreConflictLevel = "BLOCKING" | "WARNING" | "INFORMATION";

export type OrgStructureRestoreConflict = {
  kind: string;
  level: OrgStructureRestoreConflictLevel;
  message: string;
  category?: string;
  employeeName?: string | null;
  positionTitle?: string | null;
  jobTitle?: string | null;
  departmentName?: string | null;
  remediation?: string | null;
};

export type OrgStructureRestorePreview = {
  baseVersion: {
    id?: string;
    versionNumber: number;
    title: string;
    status?: string;
  };
  snapshotSummary: Record<string, number>;
  effectiveAsOf?: string;
  conflicts: OrgStructureRestoreConflict[];
  blocking: OrgStructureRestoreConflict[];
  warnings: OrgStructureRestoreConflict[];
  information: OrgStructureRestoreConflict[];
  assignmentConflicts?: OrgStructureRestoreConflict[];
  hasBlockingConflicts: boolean;
  hasWarnings: boolean;
  canCreateProposedVersion: boolean;
  hasConflicts?: boolean;
  note: string;
};

export type OrgStructureVersionWorkflowCapabilities = {
  canCreate: boolean;
  canApprove: boolean;
  canPublish: boolean;
  canActivate: boolean;
  canReturnForCorrection?: boolean;
};

export type OrgStructureVersionListMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type OrgStructureVersionListResponse = {
  operationalVersionId: string | null;
  publishedVersionId: string | null;
  /** همان operationalVersionId — سازگاری با UI قدیمی */
  currentVersionId: string | null;
  versions: OrgStructureVersionMeta[];
  meta?: OrgStructureVersionListMeta;
};

export type OrgStructureVersionListQuery = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  companyRole?: "operational" | "published";
};

export type OrgStructureVersionPublishResult = OrgStructureVersionMeta & {
  effectiveFrom?: string;
  previousOperationalVersionId?: string | null;
};

export type OrgStructureVersionActivateResult = {
  skipped?: boolean;
  reason?: string;
  message?: string;
  versionId: string;
  operationType?: string;
  structuralEffectiveFrom?: string;
  versionValidFrom?: string | null;
  operationalAppliedAt?: string;
  isOperationalForCompany?: boolean;
  applyResult?: unknown;
  preflightWarnings?: PublishPreflightConflict[];
  applyPlan?: OrgStructurePublishPreflight["applyPlan"] | null;
  previousOperationalVersionId?: string | null;
};

export type PublishPreflightConflict = {
  kind: string;
  severity: "critical" | "warning";
  message: string;
  employeeName?: string;
  positionTitle?: string;
  jobTitle?: string;
  departmentName?: string;
};

export type OrgStructurePreflightDatePolicy = {
  draftStructuralCheck: {
    applyEffectiveAsOf: string;
    dateSource: string;
    isFutureReferenceDate?: boolean;
  };
  activationReadinessCheck: {
    applyEffectiveAsOf: string;
    dateSource: string;
    note?: string;
  };
  publishPreflightUses?: string;
  activateApplyUses?: string;
  versionValidFrom?: string | null;
  futureValidFromNote?: string | null;
  decreeValidFrom?: {
    dateIso: string;
    role: string;
    note?: string;
  } | null;
};

export type OrgStructurePublishPreflight = {
  version: {
    id: string;
    versionNumber: number;
    title: string;
    status: string;
    validFrom: string | null;
  };
  preflightPhase?: "PUBLISH" | "ACTIVATE";
  applyEffectiveAsOf?: string;
  structuralEffectiveFrom?: string;
  structuralEffectiveFromSource?: string;
  effectiveDatePolicy?: OrgStructurePreflightDatePolicy;
  applyPlanScope?: string;
  /** تاریخ مصوبه — متادیتا؛ distinct from applyEffectiveAsOf */
  decreeValidFrom?: string | null;
  critical: PublishPreflightConflict[];
  warnings: PublishPreflightConflict[];
  hasBlockingConflicts: boolean;
  applyPlan: Record<
    string,
    {
      upsert?: number;
      deactivate?: number;
      close?: number;
      added?: number;
      updated?: number;
      orphanedInDatabase?: number;
      policyNote?: string;
    }
  >;
  snapshotSummary: Record<string, number>;
};

export type PositionSnapshotResponsibility = {
  responsibilityId?: string;
  title?: string;
  description?: string | null;
  importance?: string;
  expectedResult?: string | null;
  measurementMethod?: string | null;
  weight?: number | null;
};

export type PositionSnapshotAuthority = {
  authorityId?: string;
  title?: string;
  description?: string | null;
  authorityType?: string;
  limitValue?: number | null;
};

export type PositionSnapshotCondition = {
  conditionId?: string;
  conditionType?: string;
  title?: string;
  description?: string | null;
  minimumValue?: string | null;
  isMandatory?: boolean;
  priority?: number | null;
};

/** @deprecated از انواع تفکیک‌شده استفاده کنید */
export type PositionSnapshotFacet = PositionSnapshotResponsibility &
  PositionSnapshotAuthority &
  PositionSnapshotCondition;

export type OrgStructureVersionContent = {
  versionId: string;
  companyId: string;
  captureAsOfDate: string;
  orgLevels: {
    entityId: string;
    name: string;
    code: string;
    rank: number;
    description: string | null;
    isActive: boolean;
  }[];
  departments: {
    entityId: string;
    parentEntityId: string | null;
    name: string;
    code: string | null;
    description?: string | null;
    mission?: string | null;
    process?: string | null;
    supplementaryDescription?: string | null;
    organizationalLevelEntityId?: string | null;
    orgLevelName: string | null;
    orgLevelCode?: string | null;
    orgLevelRank?: number | null;
    managerPositionEntityId: string | null;
    unitRole: string | null;
    isSalesUnit: boolean;
    status: string;
  }[];
  positions: {
    entityId: string;
    departmentEntityId: string | null;
    departmentName: string | null;
    title: string;
    positionCode: string;
    purpose?: string | null;
    description?: string | null;
    positionType?: string | null;
    managementLevel?: string | null;
    capacity: number;
    status: string;
    isManagerial: boolean;
    responsibilities?: PositionSnapshotResponsibility[];
    authorities?: PositionSnapshotAuthority[];
    conditions?: PositionSnapshotCondition[];
  }[];
  positionRelations: {
    entityId: string;
    parentPositionEntityId: string;
    childPositionEntityId: string;
    parentPositionTitle: string;
    childPositionTitle: string;
    status: string;
    startDate: string;
    endDate: string | null;
  }[];
  jobFamilies: {
    entityId: string;
    parentEntityId?: string | null;
    name: string;
    code?: string | null;
    description?: string | null;
    status: string;
  }[];
  jobLevels: {
    entityId: string;
    name: string;
    code?: string | null;
    rank: number;
    description?: string | null;
  }[];
  jobs: {
    entityId: string;
    jobFamilyEntityId?: string | null;
    jobFamilyName: string | null;
    jobLevelEntityId?: string | null;
    jobLevelName: string | null;
    parentJobEntityId?: string | null;
    title: string;
    code?: string | null;
    purpose?: string | null;
    supplementaryDescription?: string | null;
    qualificationConditions?: string | null;
    status: string;
  }[];
  positionJobLinks: {
    positionEntityId: string;
    jobEntityId: string;
    positionTitle: string;
    jobTitle: string;
    validFrom: string;
    validTo: string | null;
    employeeCountAtCapture: number;
  }[];
  employeePositionAssignments?: {
    id: string;
    employeeId: string;
    employeeDisplayName: string;
    employeeCode: string | null;
    positionEntityId: string;
    workDepartmentEntityId: string | null;
    assignmentType: string;
    isPrimary: boolean;
    startDate: string;
    endDate: string | null;
    status: string;
    provenance?: string;
    sourceLiveAssignmentId?: string | null;
  }[];
  employeeJobAssignments?: {
    id: string;
    employeeId: string;
    employeeDisplayName: string;
    employeeCode: string | null;
    jobEntityId: string;
    isPrimary: boolean;
    startDate: string;
    endDate: string | null;
    status: string;
    provenance?: string;
    sourceLiveAssignmentId?: string | null;
  }[];
};