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

export type OrgStructureVersionListResponse = {
  operationalVersionId: string | null;
  publishedVersionId: string | null;
  /** همان operationalVersionId — سازگاری با UI قدیمی */
  currentVersionId: string | null;
  versions: OrgStructureVersionMeta[];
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

export type OrgStructurePublishPreflight = {
  version: {
    id: string;
    versionNumber: number;
    title: string;
    status: string;
    validFrom: string;
  };
  preflightPhase?: "PUBLISH" | "ACTIVATE";
  applyEffectiveAsOf?: string;
  structuralEffectiveFrom?: string;
  applyPlanScope?: string;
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
    status: string;
    orgLevelName: string | null;
    managerPositionEntityId: string | null;
    unitRole: string | null;
    isSalesUnit: boolean;
  }[];
  positions: {
    entityId: string;
    departmentEntityId: string | null;
    departmentName: string | null;
    title: string;
    positionCode: string;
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
  jobFamilies: { entityId: string; name: string; status: string }[];
  jobLevels: { entityId: string; name: string; rank: number }[];
  jobs: {
    entityId: string;
    title: string;
    status: string;
    jobFamilyName: string | null;
    jobLevelName: string | null;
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
};