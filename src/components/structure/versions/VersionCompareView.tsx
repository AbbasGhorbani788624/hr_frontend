import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  ExternalLink,
  Filter,
  Layers,
  Search,
  X,
} from "lucide-react";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { Button } from "../../ui/Button";
import { Input } from "../../ui/Input";
import {
  buildEntityOverview,
  buildPositionDisplayItems,
  COMPARE_ENTITY_SECTIONS,
  computeCompareTotals,
  filterPositionItems,
  groupPositionsByDepartment,
  sectionWithMostChanges,
  tallyPositionFieldChanges,
  type CompareEntityKey,
  type PositionDisplayItem,
  type PositionFilterState,
} from "../../../lib/versionCompareAnalytics";
import { formatVersionCompareValue } from "../../../lib/formatVersionCompareValue";
import {
  orientCompareDiff,
  type EntityCollectionDiff,
  type VersionCompareResult,
} from "./VersionDiffDisplay";

const POSITION_FIELD_FILTER_OPTIONS = [
  "عنوان",
  "کد پست",
  "واحد سازمانی",
  "سطح مدیریت",
  "نوع پست",
  "توضیحات",
  "هدف",
];

function countFacetBlockTotal(
  diff: VersionCompareResult,
): number {
  let n = 0;
  for (const pos of diff.positionFacets?.byPosition ?? []) {
    for (const block of [pos.responsibility, pos.authority, pos.condition]) {
      if (!block) {
        continue;
      }
      n +=
        (block.added?.length ?? 0) +
        (block.removed?.length ?? 0) +
        (block.fieldChanges?.length ?? 0);
    }
  }
  return n;
}

function SummaryStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "added" | "removed" | "changed" | "fields";
}) {
  const toneClass =
    tone === "added"
      ? "text-success"
      : tone === "removed"
        ? "text-danger"
        : tone === "changed"
          ? "text-primary"
          : "text-text-secondary";
  return (
    <div className="rounded-lg border border-border/70 bg-surface-hover px-3 py-2 text-center">
      <p className={`text-lg font-bold tabular-nums ${toneClass}`}>
        {toFarsiNumber(String(value))}
      </p>
      <p className="text-xs text-text-secondary">{label}</p>
    </div>
  );
}

function TwoColumnFieldDiff({
  rows,
}: {
  rows: { field?: string; fieldLabel: string; before: unknown; after: unknown }[];
}) {
  if (rows.length === 0) {
    return null;
  }
  return (
    <div className="mt-2 overflow-x-auto rounded-lg border border-border/60">
      <table className="w-full min-w-[280px] text-sm">
        <thead>
          <tr className="border-b border-border/60 bg-table-header/90 text-xs text-text-secondary">
            <th className="px-3 py-2 text-right font-medium">فیلد</th>
            <th className="px-3 py-2 text-right font-medium">نسخه قدیمی‌تر</th>
            <th className="px-3 py-2 text-right font-medium">نسخه جدیدتر</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.fieldLabel} className="border-b border-border/40 last:border-0">
              <td className="px-3 py-2 font-medium text-text-primary">{row.fieldLabel}</td>
              <td className="px-3 py-2 text-text-secondary">
                {formatVersionCompareValue(row.before, {
                  field: row.field,
                  fieldLabel: row.fieldLabel,
                })}
              </td>
              <td className="px-3 py-2 text-text-primary">
                {formatVersionCompareValue(row.after, {
                  field: row.field,
                  fieldLabel: row.fieldLabel,
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EntityCollectionBody({ diff }: { diff: EntityCollectionDiff }) {
  return (
  <div className="space-y-2 px-3 pb-3 pt-1">
      {diff.added.map((row, i) => (
        <div
          key={`a-${i}`}
          className="rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm"
        >
          <span className="text-success">افزوده در نسخه جدیدتر: </span>
          {row.label}
        </div>
      ))}
      {diff.removed.map((row, i) => (
        <div
          key={`r-${i}`}
          className="rounded-lg border border-danger/30 bg-danger-subtle px-3 py-2 text-sm"
        >
          <span className="text-danger">حذف از Snapshot نسخه جدیدتر: </span>
          {row.label}
        </div>
      ))}
      {diff.changed.map((row, i) => (
        <details
          key={`c-${i}`}
          className="rounded-lg border border-border/60 bg-surface-hover"
        >
          <summary className="cursor-pointer list-none px-3 py-2 text-sm font-medium text-text-primary [&::-webkit-details-marker]:hidden">
            {row.label}
            <span className="mr-2 text-xs font-normal text-text-secondary">
              ({toFarsiNumber(String(row.fieldChanges.length))} فیلد)
            </span>
          </summary>
          <div className="border-t border-border/50 px-3 pb-3">
            <TwoColumnFieldDiff rows={row.fieldChanges} />
          </div>
        </details>
      ))}
    </div>
  );
}

function PositionItemRow({
  item,
  onOpenVersion,
}: {
  item: PositionDisplayItem;
  onOpenVersion?: () => void;
}) {
  const kindLabel =
    item.kind === "added" ? "افزوده" : item.kind === "removed" ? "حذف از Snapshot" : "تغییر";
  const kindClass =
    item.kind === "added"
      ? "text-success"
      : item.kind === "removed"
        ? "text-danger"
        : "text-primary";

  return (
    <details className="group rounded-lg border border-border/60 bg-background">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-4 shrink-0 text-text-secondary group-open:rotate-180" />
        <p className="min-w-0 flex-1 font-medium text-text-primary">{item.title}</p>
        <span className={`shrink-0 text-xs font-medium ${kindClass}`}>{kindLabel}</span>
        {item.kind === "changed" ? (
          <span className="shrink-0 text-xs text-text-secondary">
            {toFarsiNumber(String(item.fieldChanges.length))} فیلد
          </span>
        ) : null}
      </summary>
      <div className="border-t border-border/50 px-3 pb-3 pt-2">
        <dl className="grid gap-1 text-xs text-text-secondary sm:grid-cols-2">
          {item.positionCode ? (
            <div>
              <dt className="inline">کد پست: </dt>
              <dd className="inline text-text-primary">{item.positionCode}</dd>
            </div>
          ) : null}
          <div>
            <dt className="inline">واحد: </dt>
            <dd className="inline text-text-primary">{item.departmentName}</dd>
          </div>
          {item.movedUnit ? (
            <div className="sm:col-span-2 text-warning">انتقال بین واحدها در نسخه جدیدتر</div>
          ) : null}
        </dl>
        {item.kind === "changed" ? <TwoColumnFieldDiff rows={item.fieldChanges} /> : null}
        {onOpenVersion ? (
          <Button type="button" variant="ghost" className="mt-2 h-8 gap-1 text-xs" onClick={onOpenVersion}>
            <ExternalLink className="size-3.5" />
            مشاهده نسخه جدیدتر
          </Button>
        ) : null}
      </div>
    </details>
  );
}

function PositionsSection({
  diff,
  defaultOpen,
  onOpenVersion,
}: {
  diff: EntityCollectionDiff;
  defaultOpen: boolean;
  onOpenVersion?: () => void;
}) {
  const allItems = useMemo(() => buildPositionDisplayItems(diff), [diff]);
  const [filter, setFilter] = useState<PositionFilterState>({
    query: "",
    changeKind: "all",
    fieldLabels: new Set(),
  });

  const filteredItems = useMemo(
    () => filterPositionItems(allItems, filter),
    [allItems, filter],
  );
  const groups = useMemo(
    () => groupPositionsByDepartment(filteredItems),
    [filteredItems],
  );

  const toggleFieldFilter = (label: string) => {
    setFilter((prev) => {
      const next = new Set(prev.fieldLabels);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return { ...prev, fieldLabels: next };
    });
  };

  const clearFilters = () => {
    setFilter({ query: "", changeKind: "all", fieldLabels: new Set() });
  };

  const hasActiveFilter =
    filter.query.trim() !== "" || filter.changeKind !== "all" || filter.fieldLabels.size > 0;

  return (
    <details
      open={defaultOpen}
      className="rounded-xl border border-border bg-surface"
    >
      <summary className="cursor-pointer list-none px-4 py-3 text-sm font-bold text-text-primary [&::-webkit-details-marker]:hidden">
        <span>پست‌ها</span>
        <span className="mr-2 text-xs font-normal text-text-secondary">
          (+{toFarsiNumber(String(diff.summary.added))} / −
          {toFarsiNumber(String(diff.summary.removed))} / ~
          {toFarsiNumber(String(diff.summary.changed))})
        </span>
      </summary>

      <div className="space-y-3 border-t border-border/60 px-4 pb-4 pt-3">
        <div className="flex flex-wrap items-end gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary" />
            <Input
              value={filter.query}
              onChange={(e) => setFilter((p) => ({ ...p, query: e.target.value }))}
              placeholder="جستجو عنوان، کد یا واحد…"
              className="h-10 pr-10"
            />
          </div>
          <select
            className="h-10 rounded-lg border border-border bg-input px-3 text-sm text-text-primary"
            value={filter.changeKind}
            onChange={(e) =>
              setFilter((p) => ({
                ...p,
                changeKind: e.target.value as PositionFilterState["changeKind"],
              }))
            }
          >
            <option value="all">همه تغییرات</option>
            <option value="added">افزوده‌شده</option>
            <option value="removed">حذف‌شده</option>
            <option value="changed">تغییرکرده</option>
          </select>
          {hasActiveFilter ? (
            <Button type="button" variant="ghost" className="h-10 gap-1 text-xs" onClick={clearFilters}>
              <X className="size-4" />
              پاک کردن فیلتر
            </Button>
          ) : null}
        </div>

        <FieldFilterChips filter={filter} onToggle={toggleFieldFilter} />

        {filteredItems.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-text-secondary">
            {hasActiveFilter
              ? "با فیلتر فعلی پستی یافت نشد."
              : "تغییری در پست‌ها ثبت نشده است."}
          </p>
        ) : (
          <div className="space-y-2">
            {groups.map((group) => (
              <details
                key={group.departmentName}
                className="rounded-lg border border-border/70 bg-input/40"
                open={groups.length <= 8}
              >
                <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                  <Building2 className="size-4 text-primary" />
                  <span className="flex-1">{group.departmentName}</span>
                  <span className="text-xs font-normal text-text-secondary">
                    ~{toFarsiNumber(String(group.changed))} تغییر
                    {group.added > 0 ? ` · +${toFarsiNumber(String(group.added))}` : ""}
                    {group.removed > 0 ? ` · −${toFarsiNumber(String(group.removed))}` : ""}
                  </span>
                </summary>
                <div className="space-y-2 border-t border-border/50 p-2">
                  {group.items.map((item, idx) => (
                    <PositionItemRow
                      key={`${item.kind}-${item.entityId ?? item.label}-${idx}`}
                      item={item}
                      onOpenVersion={onOpenVersion}
                    />
                  ))}
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

function FieldFilterChips({
  filter,
  onToggle,
}: {
  filter: PositionFilterState;
  onToggle: (label: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Filter className="size-3.5 text-text-secondary" />
      <span className="text-xs text-text-secondary">فیلد:</span>
      {POSITION_FIELD_FILTER_OPTIONS.map((label) => {
        const active = filter.fieldLabels.has(label);
        return (
          <button
            key={label}
            type="button"
            onClick={() => onToggle(label)}
            className={`rounded-full border px-2.5 py-0.5 text-xs transition ${
              active
                ? "border-primary/50 bg-primary/10 text-primary"
                : "border-border text-text-secondary hover:border-primary/30"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function FacetSection({
  diff,
  defaultOpen,
}: {
  diff: VersionCompareResult;
  defaultOpen: boolean;
}) {
  const total = countFacetBlockTotal(diff);
  if (total === 0) {
    return null;
  }
  return (
    <details
      open={defaultOpen}
      className="rounded-xl border border-border bg-surface"
    >
      <summary className="cursor-pointer list-none px-4 py-3 text-sm font-bold [&::-webkit-details-marker]:hidden">
        مسئولیت‌ها، اختیارات و شرایط
        <span className="mr-2 text-xs font-normal text-text-secondary">
          ({toFarsiNumber(String(total))} مورد)
        </span>
      </summary>
      <div className="space-y-2 border-t border-border/60 px-4 pb-4 pt-2">
        {diff.positionFacets?.byPosition.map((posDiff) => (
          <FacetPositionBlock key={posDiff.positionLabel} posDiff={posDiff} />
        ))}
      </div>
    </details>
  );
}

function FacetPositionBlock({
  posDiff,
}: {
  posDiff: NonNullable<VersionCompareResult["positionFacets"]>["byPosition"][number];
}) {
  const kinds: { key: "responsibility" | "authority" | "condition"; title: string }[] = [
    { key: "responsibility", title: "مسئولیت‌ها" },
    { key: "authority", title: "اختیارات" },
    { key: "condition", title: "شرایط احراز" },
  ];
  const hasAny = kinds.some((k) => {
    const b = posDiff[k.key];
    return b && ((b.added?.length ?? 0) + (b.removed?.length ?? 0) + (b.fieldChanges?.length ?? 0) > 0);
  });
  if (!hasAny) {
    return null;
  }
  return (
    <details className="rounded-lg border border-border/60 bg-background">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
        {posDiff.positionLabel}
      </summary>
      <div className="space-y-2 border-t border-border/40 px-3 pb-2 pt-1">
        {kinds.map(({ key, title }) => {
          const block = posDiff[key];
          if (!block) {
            return null;
          }
          const n =
            (block.added?.length ?? 0) +
            (block.removed?.length ?? 0) +
            (block.fieldChanges?.length ?? 0);
          if (n === 0) {
            return null;
          }
          return (
            <div key={key}>
              <p className="text-xs font-semibold text-text-primary">{title}</p>
              <ul className="mr-2 mt-1 space-y-1 text-xs text-text-secondary">
                {block.added?.map((row, i) => (
                  <li key={`a${i}`} className="text-success">
                    افزوده: {row.title ?? "—"}
                  </li>
                ))}
                {block.removed?.map((row, i) => (
                  <li key={`r${i}`} className="text-warning">
                    حذف: {row.title ?? "—"}
                  </li>
                ))}
                {block.fieldChanges?.map((row, i) => (
                  <li key={`f${i}`}>
                    {row.title ?? "—"} — {row.fieldLabel}:{" "}
                    {formatVersionCompareValue(row.before, { fieldLabel: row.fieldLabel })} →{" "}
                    {formatVersionCompareValue(row.after, { fieldLabel: row.fieldLabel })}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </details>
  );
}

function EntitySection({
  title,
  diff,
  defaultOpen,
  noChange,
  children,
}: {
  title: string;
  diff: EntityCollectionDiff;
  defaultOpen: boolean;
  noChange?: boolean;
  children?: ReactNode;
}) {
  const total = diff.summary.added + diff.summary.removed + diff.summary.changed;
  return (
    <details
      open={defaultOpen && total > 0}
      className={`rounded-xl border border-border ${noChange ? "opacity-70" : "bg-surface"}`}
    >
      <summary className="cursor-pointer list-none px-4 py-3 text-sm font-bold text-text-primary [&::-webkit-details-marker]:hidden">
        {title}
        {total === 0 ? (
          <span className="mr-2 text-xs font-normal text-text-secondary">بدون تغییر</span>
        ) : (
          <span className="mr-2 text-xs font-normal text-text-secondary">
            (+{toFarsiNumber(String(diff.summary.added))} / −
            {toFarsiNumber(String(diff.summary.removed))} / ~
            {toFarsiNumber(String(diff.summary.changed))})
          </span>
        )}
      </summary>
      {total > 0 ? children ?? <EntityCollectionBody diff={diff} /> : null}
    </details>
  );
}

export function VersionCompareView({
  diff: rawDiff,
  newerVersionId,
  onOpenVersionSnapshot,
}: {
  diff: VersionCompareResult;
  newerVersionId?: string;
  onOpenVersionSnapshot?: (versionId: string) => void;
}) {
  const diff = useMemo(() => orientCompareDiff(rawDiff), [rawDiff]);
  const totals = useMemo(() => computeCompareTotals(diff), [diff]);
  const overview = useMemo(() => buildEntityOverview(diff), [diff]);
  const hottestSection = useMemo(() => sectionWithMostChanges(overview), [overview]);
  const positionFieldTally = useMemo(
    () => [...tallyPositionFieldChanges(diff.positions).entries()].sort((a, b) => b[1] - a[1]),
    [diff.positions],
  );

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

  const openNewer = () => {
    if (newerVersionId && onOpenVersionSnapshot) {
      onOpenVersionSnapshot(newerVersionId);
    }
  };

  const hasAnyChange = totals.added + totals.removed + totals.changed + totals.fieldChanges > 0;

  const getDiffBlock = (key: CompareEntityKey): EntityCollectionDiff => {
    if (key === "positionFacets") {
      return emptyEntity();
    }
    if (key === "employeePositionAssignments" || key === "employeeJobAssignments") {
      return diff[key] ?? emptyEntity();
    }
    return diff[key];
  };

  return (
    <div className="space-y-4" dir="rtl">
      <header className="rounded-xl border border-border bg-table-header px-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-text-secondary">مقایسه نسخه‌های ساختار سازمانی</p>
            <h2 className="mt-1 flex flex-wrap items-center gap-2 text-base font-bold text-text-primary">
              <span>
                نسخه {toFarsiNumber(String(olderNum))} «{olderMeta.title}»
              </span>
              <ArrowLeft className="size-4 text-primary" aria-hidden />
              <span>
                نسخه {toFarsiNumber(String(newerNum))} «{newerMeta.title}»
              </span>
            </h2>
            <p className="mt-2 text-xs text-text-secondary">
              جهت نمایش: نسخه قدیمی‌تر به جدیدتر (Snapshot)
              {selectionSwapped ? " — ترتیب انتخاب شما اصلاح شد." : ""}
            </p>
          </div>
          <p
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              hasAnyChange
                ? "bg-primary/10 text-primary"
                : "bg-input text-text-secondary"
            }`}
          >
            {hasAnyChange ? "دارای اختلاف" : "بدون اختلاف"}
          </p>
        </div>
        {positionFieldTally.length > 0 ? (
          <p className="mt-3 text-xs text-text-secondary">
            پرتکرارترین فیلدهای تغییر در پست‌ها:{" "}
            {positionFieldTally
              .slice(0, 4)
              .map(([name, count]) => `${name} (${toFarsiNumber(String(count))})`)
              .join(" · ")}
          </p>
        ) : null}
      </header>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <SummaryStat label="افزوده" value={totals.added} tone="added" />
        <SummaryStat label="حذف از Snapshot" value={totals.removed} tone="removed" />
        <SummaryStat label="موجودیت تغییرکرده" value={totals.changed} tone="changed" />
        <SummaryStat label="تغییر فیلد" value={totals.fieldChanges} tone="fields" />
      </section>

      <section className="rounded-xl border border-border bg-input/60 p-3">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-text-primary">
          <Layers className="size-4 text-primary" />
          خلاصه موجودیت‌ها
        </div>
        <ul className="divide-y divide-border/50 text-sm">
          {overview.map((row) => (
            <li
              key={row.key}
              className={`flex flex-wrap items-center justify-between gap-2 py-2 ${
                row.hasDiff ? "text-text-primary" : "text-text-secondary"
              }`}
            >
              <span>{row.title}</span>
              <span className="text-xs">
                {row.hasDiff ? (
                  <>
                    {row.added > 0 ? (
                      <span className="text-success">+{toFarsiNumber(String(row.added))} </span>
                    ) : null}
                    {row.removed > 0 ? (
                      <span className="text-danger">−{toFarsiNumber(String(row.removed))} </span>
                    ) : null}
                    {row.changed > 0 ? (
                      <span className="text-primary">
                        ~{toFarsiNumber(String(row.changed))}{" "}
                      </span>
                    ) : null}
                    {row.fieldChanges > 0 && row.key === "positionFacets" ? (
                      <span>{toFarsiNumber(String(row.fieldChanges))} فیلد facet</span>
                    ) : null}
                  </>
                ) : (
                  "بدون تغییر"
                )}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-text-secondary">
          حذف از Snapshot نسخه جدیدتر به معنی حذف فیزیکی از دیتابیس نیست.
        </p>
      </section>

      {!hasAnyChange ? (
        <p className="rounded-xl border border-border bg-surface px-4 py-6 text-center text-sm text-text-secondary">
          تغییری بین این دو نسخه یافت نشد.
        </p>
      ) : null}

      <div className="space-y-2">
        {COMPARE_ENTITY_SECTIONS.map(({ key, title }) => {
          if (key === "positions") {
            const block = diff.positions;
            const hasPos =
              block.summary.added + block.summary.removed + block.summary.changed > 0;
            if (hasPos) {
              return (
                <PositionsSection
                  key={key}
                  diff={block}
                  defaultOpen={hottestSection === "positions"}
                  onOpenVersion={
                    newerVersionId && onOpenVersionSnapshot ? openNewer : undefined
                  }
                />
              );
            }
            return (
              <EntitySection
                key={key}
                title={title}
                diff={block}
                defaultOpen={false}
                noChange
              />
            );
          }
          if (key === "positionFacets") {
            const facetCount = countFacetBlockTotal(diff);
            if (facetCount === 0) {
              return (
                <EntitySection
                  key={key}
                  title={title}
                  diff={emptyEntity()}
                  defaultOpen={false}
                  noChange
                />
              );
            }
            return (
              <FacetSection key={key} diff={diff} defaultOpen={hottestSection === key} />
            );
          }
          const block = getDiffBlock(key);
          const noChange =
            block.summary.added + block.summary.removed + block.summary.changed === 0;
          return (
            <EntitySection
              key={key}
              title={title}
              diff={block}
              defaultOpen={hottestSection === key}
              noChange={noChange}
            >
              {key === "positionJobLinks" && diff.derivedPositionJobLinksNote ? (
                <>
                  <p className="px-4 pt-2 text-xs text-text-secondary">
                    {diff.derivedPositionJobLinksNote}
                  </p>
                  <EntityCollectionBody diff={block} />
                </>
              ) : undefined}
            </EntitySection>
          );
        })}
      </div>
    </div>
  );
}

const emptyEntity = (): EntityCollectionDiff => ({
  added: [],
  removed: [],
  changed: [],
  summary: { added: 0, removed: 0, changed: 0 },
});