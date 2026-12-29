import { useMemo, useState, type ReactNode } from "react";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export type FieldChange = {
  fieldLabel: string;
  before: unknown;
  after: unknown;
};

export type EntityCollectionDiff = {
  added: { label: string }[];
  removed: { label: string }[];
  changed: { label: string; fieldChanges: FieldChange[] }[];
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

function formatVal(value: unknown): string {
  if (value === true) {
    return "بله";
  }
  if (value === false) {
    return "خیر";
  }
  if (value == null || value === "") {
    return "—";
  }
  return String(value);
}

function countFacetBlock(block?: FacetListDiff): number {
  if (!block) {
    return 0;
  }
  return (
    (block.added?.length ?? 0) +
    (block.removed?.length ?? 0) +
    (block.fieldChanges?.length ?? 0)
  );
}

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

function CollapsibleDiffGroup({
  title,
  summary,
  defaultOpen,
  children,
}: {
  title: string;
  summary: { added: number; removed: number; changed: number };
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const total = summary.added + summary.removed + summary.changed;
  if (total === 0) {
    return null;
  }
  return (
    <details
      open={defaultOpen}
      className="group rounded-xl border border-border bg-background/50"
    >
      <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-bold text-text-primary [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span className="mr-2 text-xs font-normal text-text-secondary">
          (+{toFarsiNumber(String(summary.added))} / −{toFarsiNumber(String(summary.removed))} /
          ~{toFarsiNumber(String(summary.changed))})
        </span>
      </summary>
      <ul className="space-y-1.5 border-t border-border/60 px-3 py-2 text-sm text-text-secondary">
        {children}
      </ul>
    </details>
  );
}

function Li({ children }: { children: ReactNode }) {
  return <li className="leading-6">{children}</li>;
}

function EntityCollectionDiffBody({
  diff,
}: {
  diff: EntityCollectionDiff;
}) {
  return (
    <>
      {diff.added.map((row, i) => (
        <Li key={`a${i}`}>
          <span className="text-success">افزوده در نسخه جدیدتر:</span> {row.label}
        </Li>
      ))}
      {diff.removed.map((row, i) => (
        <Li key={`r${i}`}>
          <span className="text-warning">حذف از Snapshot نسخه جدیدتر:</span>{" "}
          {row.label}
        </Li>
      ))}
      {diff.changed.map((row, i) => (
        <Li key={`c${i}`}>
          <span className="font-medium text-text-primary">{row.label}</span>
          <ul className="mr-4 mt-1 list-disc space-y-0.5">
            {row.fieldChanges.map((fc, j) => (
              <li key={j}>
                {fc.fieldLabel}:{" "}
                <span className="text-text-secondary">نسخه قدیمی‌تر</span>{" "}
                {formatVal(fc.before)} →{" "}
                <span className="text-text-secondary">نسخه جدیدتر</span>{" "}
                {formatVal(fc.after)}
              </li>
            ))}
          </ul>
        </Li>
      ))}
    </>
  );
}

function totalEntityDiff(diff?: EntityCollectionDiff) {
  if (!diff) {
    return 0;
  }
  return diff.summary.added + diff.summary.removed + diff.summary.changed;
}

export function VersionDiffDisplay({ diff: rawDiff }: { diff: VersionCompareResult }) {
  const diff = useMemo(() => orientCompareDiff(rawDiff), [rawDiff]);
  const [facetsOpen, setFacetsOpen] = useState(false);

  const olderNum =
    rawDiff.compareOrientation?.olderVersionNumber ??
    Math.min(rawDiff.leftVersion.versionNumber, rawDiff.rightVersion.versionNumber);
  const newerNum =
    rawDiff.compareOrientation?.newerVersionNumber ??
    Math.max(rawDiff.leftVersion.versionNumber, rawDiff.rightVersion.versionNumber);
  const olderMeta =
    rawDiff.leftVersion.versionNumber === olderNum
      ? rawDiff.leftVersion
      : rawDiff.rightVersion;
  const newerMeta =
    rawDiff.leftVersion.versionNumber === newerNum
      ? rawDiff.leftVersion
      : rawDiff.rightVersion;
  const selectionSwapped = rawDiff.compareOrientation?.userLeftIsOlder === false;

  const facetTotal =
    diff.positionFacets?.byPosition.reduce((acc, pos) => {
      return (
        acc +
        countFacetBlock(pos.responsibility) +
        countFacetBlock(pos.authority) +
        countFacetBlock(pos.condition)
      );
    }, 0) ?? 0;

  const hasAnyChange =
    totalEntityDiff(diff.orgLevels) +
      totalEntityDiff(diff.departments) +
      totalEntityDiff(diff.positions) +
      totalEntityDiff(diff.positionRelations) +
      totalEntityDiff(diff.jobFamilies) +
      totalEntityDiff(diff.jobLevels) +
      totalEntityDiff(diff.jobs) +
      totalEntityDiff(diff.positionJobLinks) +
      totalEntityDiff(diff.employeePositionAssignments) +
      totalEntityDiff(diff.employeeJobAssignments) +
      facetTotal >
    0;

  return (
    <div className="space-y-2">
      <p className="text-sm text-text-secondary">
        مقایسه Snapshot: نسخه قدیمی‌تر{" "}
        {toFarsiNumber(String(olderNum))} «{olderMeta.title}» → نسخه جدیدتر{" "}
        {toFarsiNumber(String(newerNum))} «{newerMeta.title}»
        {selectionSwapped ? (
          <span className="mt-1 block text-xs text-warning">
            ترتیب انتخاب شما معکوس بود؛ جهت نمایش بر اساس شماره نسخه اصلاح شد.
          </span>
        ) : null}
        <span className="mt-1 block text-xs">
          حذف از Snapshot نسخه جدیدتر به معنی حذف فیزیکی از دیتابیس نیست.
        </span>
      </p>

      {!hasAnyChange ? (
        <p className="rounded-lg border border-border bg-background/50 px-3 py-2 text-sm text-text-secondary">
          تغییری بین این دو نسخه یافت نشد.
        </p>
      ) : null}

      <CollapsibleDiffGroup title="رده‌های سازمانی (OrgLevels)" summary={diff.orgLevels.summary}>
        <EntityCollectionDiffBody diff={diff.orgLevels} />
      </CollapsibleDiffGroup>

      <CollapsibleDiffGroup title="واحدهای سازمانی" summary={diff.departments.summary}>
        <EntityCollectionDiffBody diff={diff.departments} />
      </CollapsibleDiffGroup>

      <CollapsibleDiffGroup title="پست‌ها" summary={diff.positions.summary}>
        <EntityCollectionDiffBody diff={diff.positions} />
      </CollapsibleDiffGroup>

      <CollapsibleDiffGroup title="روابط پست‌ها" summary={diff.positionRelations.summary}>
        <EntityCollectionDiffBody diff={diff.positionRelations} />
      </CollapsibleDiffGroup>

      <CollapsibleDiffGroup title="دسته‌های شغلی" summary={diff.jobFamilies.summary}>
        <EntityCollectionDiffBody diff={diff.jobFamilies} />
      </CollapsibleDiffGroup>

      <CollapsibleDiffGroup title="سطوح شغلی" summary={diff.jobLevels.summary}>
        <EntityCollectionDiffBody diff={diff.jobLevels} />
      </CollapsibleDiffGroup>

      <CollapsibleDiffGroup title="مشاغل" summary={diff.jobs.summary}>
        <EntityCollectionDiffBody diff={diff.jobs} />
      </CollapsibleDiffGroup>

      <CollapsibleDiffGroup
        title="پیوند پست و شغل (مشتق از انتساب یا ثبت‌شده)"
        summary={diff.positionJobLinks.summary}
      >
        {diff.derivedPositionJobLinksNote ? (
          <p className="mb-2 px-1 text-xs text-text-secondary">{diff.derivedPositionJobLinksNote}</p>
        ) : null}
        <EntityCollectionDiffBody diff={diff.positionJobLinks} />
      </CollapsibleDiffGroup>

      {diff.employeePositionAssignments ? (
        <CollapsibleDiffGroup
          title="انتساب پست کارمند"
          summary={diff.employeePositionAssignments.summary}
        >
          <EntityCollectionDiffBody diff={diff.employeePositionAssignments} />
        </CollapsibleDiffGroup>
      ) : null}

      {diff.employeeJobAssignments ? (
        <CollapsibleDiffGroup
          title="انتساب شغل کارمند"
          summary={diff.employeeJobAssignments.summary}
        >
          <EntityCollectionDiffBody diff={diff.employeeJobAssignments} />
        </CollapsibleDiffGroup>
      ) : null}

      {facetTotal > 0 ? (
        <details
          open={facetsOpen}
          onToggle={(e) => setFacetsOpen(e.currentTarget.open)}
          className="rounded-xl border border-border bg-background/50"
        >
          <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-bold text-text-primary [&::-webkit-details-marker]:hidden">
            Facetهای پست (مسئولیت / اختیار / شرط)
            <span className="mr-2 text-xs font-normal text-text-secondary">
              ({toFarsiNumber(String(facetTotal))} مورد)
            </span>
          </summary>
          <div className="space-y-2 border-t border-border/60 px-3 py-2">
            {diff.positionFacets?.byPosition.map((posDiff) => (
              <FacetPositionDiff key={posDiff.positionLabel} posDiff={posDiff} />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}

function FacetPositionDiff({
  posDiff,
}: {
  posDiff: NonNullable<VersionCompareResult["positionFacets"]>["byPosition"][number];
}) {
  const kinds: { key: "responsibility" | "authority" | "condition"; title: string }[] = [
    { key: "responsibility", title: "مسئولیت‌ها" },
    { key: "authority", title: "اختیارات" },
    { key: "condition", title: "شرایط احراز" },
  ];
  return (
    <div className="text-sm">
      <p className="font-semibold text-text-primary">{posDiff.positionLabel}</p>
      {kinds.map(({ key, title }) => {
        const block = posDiff[key];
        if (!block || countFacetBlock(block) === 0) {
          return null;
        }
        return (
          <ul key={key} className="mr-2 mt-1 space-y-1 text-text-secondary">
            <li className="text-xs font-medium text-text-primary">{title}</li>
            {block.added?.map((row, i) => (
              <li key={`a${i}`} className="mr-3">
                افزوده در نسخه جدیدتر: {row.title ?? "—"}
              </li>
            ))}
            {block.removed?.map((row, i) => (
              <li key={`r${i}`} className="mr-3">
                حذف از Snapshot نسخه جدیدتر: {row.title ?? "—"}
              </li>
            ))}
            {block.fieldChanges?.map((row, i) => (
              <li key={`f${i}`} className="mr-3">
                {row.title ?? "—"} — {row.fieldLabel}: {formatVal(row.before)} →{" "}
                {formatVal(row.after)}
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}