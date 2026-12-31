import { VersionCompareView } from "./VersionCompareView";

export type FieldChange = {
  field?: string;
  fieldLabel: string;
  before: unknown;
  after: unknown;
};

export type EntityCollectionDiff = {
  added: { entityId?: string; label: string }[];
  removed: { entityId?: string; label: string }[];
  changed: { entityId?: string; label: string; fieldChanges: FieldChange[] }[];
  summary: { added: number; removed: number; changed: number };
};

type FacetListDiff = {
  added: { title?: string; facetLabel: string }[];
  removed: { title?: string; facetLabel: string }[];
  fieldChanges: {
    title?: string;
    fieldLabel: string;
    before: unknown;
    after: unknown;
  }[];
};

export type VersionCompareResult = {
  leftVersion: { versionNumber: number; title: string };
  rightVersion: { versionNumber: number; title: string };
  compareOrientation?: {
    olderVersionNumber: number;
    newerVersionNumber: number;
    userLeftIsOlder: boolean;
  };
  orgLevels: EntityCollectionDiff;
  departments: EntityCollectionDiff;
  positions: EntityCollectionDiff;
  positionRelations: EntityCollectionDiff;
  jobs: EntityCollectionDiff;
  jobFamilies: EntityCollectionDiff;
  jobLevels: EntityCollectionDiff;
  positionJobLinks: EntityCollectionDiff;
  employeePositionAssignments?: EntityCollectionDiff;
  employeeJobAssignments?: EntityCollectionDiff;
  derivedPositionJobLinksNote?: string | null;
  positionFacets?: {
    byPosition: {
      positionLabel: string;
      responsibility?: FacetListDiff;
      authority?: FacetListDiff;
      condition?: FacetListDiff;
    }[];
    totals: Record<string, { added: number; removed: number; fieldChanges: number }>;
  };
};

function mirrorEntityDiff(diff: EntityCollectionDiff): EntityCollectionDiff {
  return {
    added: diff.removed,
    removed: diff.added,
    changed: diff.changed.map((row) => ({
      ...row,
      fieldChanges: row.fieldChanges.map((fc) => ({
        ...fc,
        before: fc.after,
        after: fc.before,
      })),
    })),
    summary: {
      added: diff.summary.removed,
      removed: diff.summary.added,
      changed: diff.summary.changed,
    },
  };
}

function mirrorFacetList(block?: FacetListDiff): FacetListDiff | undefined {
  if (!block) {
    return block;
  }
  return {
    added: block.removed,
    removed: block.added,
    fieldChanges: block.fieldChanges.map((row) => ({
      ...row,
      before: row.after,
      after: row.before,
    })),
  };
}

function mirrorFacets(
  positionFacets: VersionCompareResult["positionFacets"],
): VersionCompareResult["positionFacets"] {
  if (!positionFacets) {
    return positionFacets;
  }
  return {
    totals: positionFacets.totals,
    byPosition: positionFacets.byPosition.map((pos) => ({
      ...pos,
      responsibility: mirrorFacetList(pos.responsibility),
      authority: mirrorFacetList(pos.authority),
      condition: mirrorFacetList(pos.condition),
    })),
  };
}

export function orientCompareDiff(diff: VersionCompareResult): VersionCompareResult {
  const userLeftIsOlder = diff.compareOrientation?.userLeftIsOlder ?? true;
  if (userLeftIsOlder) {
    return diff;
  }
  const mirror = (d: EntityCollectionDiff) => mirrorEntityDiff(d);
  return {
    ...diff,
    orgLevels: mirror(diff.orgLevels),
    departments: mirror(diff.departments),
    positions: mirror(diff.positions),
    positionRelations: mirror(diff.positionRelations),
    jobs: mirror(diff.jobs),
    jobFamilies: mirror(diff.jobFamilies),
    jobLevels: mirror(diff.jobLevels),
    positionJobLinks: mirror(diff.positionJobLinks),
    employeePositionAssignments: diff.employeePositionAssignments
      ? mirror(diff.employeePositionAssignments)
      : undefined,
    employeeJobAssignments: diff.employeeJobAssignments
      ? mirror(diff.employeeJobAssignments)
      : undefined,
    positionFacets: mirrorFacets(diff.positionFacets),
  };
}

export function VersionDiffDisplay({
  diff,
  newerVersionId,
  onOpenVersionSnapshot,
}: {
  diff: VersionCompareResult;
  newerVersionId?: string;
  onOpenVersionSnapshot?: (versionId: string) => void;
}) {
  return (
    <VersionCompareView
      diff={diff}
      newerVersionId={newerVersionId}
      onOpenVersionSnapshot={onOpenVersionSnapshot}
    />
  );
}