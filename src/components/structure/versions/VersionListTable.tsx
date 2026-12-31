import { ClipboardCheck, CopyPlus, Eye, PenLine, Zap } from "lucide-react";
import type { OrgStructureVersionListMeta, OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import {
  orgStructureVersionStatusLabel,
  versionCompanyRoleBadgeLabel,
  versionIsActivatable,
  versionOperationalTableLabel,
  versionStatusClass,
} from "../../../lib/orgStructureVersionLabels";
import { formatPersianDate } from "../../../utils/persianDate";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { DebouncedSearchField } from "../../../hooks/useDebouncedSearch";
import { Select } from "../../ui/Select";
import { Button } from "../../ui/Button";
import { PaginationControls } from "../../ui/PaginationControls";
import { TableActionButton } from "../../ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../../ui/tableStyles";

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "همه وضعیت‌ها" },
  { value: "PROPOSED", label: "پیش‌نویس" },
  { value: "APPROVED", label: "تأییدشده" },
  { value: "PUBLISHED", label: "منتشرشده" },
  { value: "SUPERSEDED", label: "جایگزین‌شده" },
  { value: "ARCHIVED", label: "بایگانی" },
] as const;

const ROLE_FILTER_OPTIONS = [
  { value: "", label: "همه نسخه‌ها" },
  { value: "operational", label: "نسخه عملیاتی جاری" },
  { value: "published", label: "نسخه رسمی جاری" },
] as const;

export function VersionListTable({
  versions,
  meta,
  publishedVersionId,
  operationalVersionId,
  canCreateFromBase,
  canEditDraft,
  loading,
  searchDraft,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  companyRoleFilter,
  onCompanyRoleFilterChange,
  onClearFilters,
  hasActiveFilters,
  page,
  onPageChange,
  onContinueDraft,
  onView,
  onWorkflow,
  onRestore,
  canActivate,
  onActivate,
  baseVersionById,
}: {
  versions: OrgStructureVersionMeta[];
  meta: OrgStructureVersionListMeta;
  publishedVersionId: string | null;
  operationalVersionId: string | null;
  canCreateFromBase: boolean;
  canEditDraft: boolean;
  loading: boolean;
  searchDraft: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  companyRoleFilter: string;
  onCompanyRoleFilterChange: (value: string) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  page: number;
  onPageChange: (page: number) => void;
  onContinueDraft: (id: string) => void;
  onView: (id: string) => void;
  onWorkflow: (id: string) => void;
  onRestore: (version: OrgStructureVersionMeta) => void;
  canActivate: boolean;
  onActivate: (version: OrgStructureVersionMeta) => void;
  baseVersionById: Map<string, OrgStructureVersionMeta>;
}) {
  const totalPages = meta.totalPages || 1;

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <DebouncedSearchField
          value={searchDraft}
          onChange={onSearchChange}
          placeholder="جستجو بر اساس عنوان نسخه…"
          aria-label="جستجو در نسخه‌های ساختار"
          wrapperClassName="min-w-0 flex-1 lg:max-w-md"
        />
        <VersionListFilters
          statusFilter={statusFilter}
          onStatusFilterChange={onStatusFilterChange}
          companyRoleFilter={companyRoleFilter}
          onCompanyRoleFilterChange={onCompanyRoleFilterChange}
        />
      </div>

      {hasActiveFilters ? (
        <div>
          <Button type="button" variant="secondary" className="h-8 text-xs" onClick={onClearFilters}>
            پاک کردن فیلترها
          </Button>
        </div>
      ) : null}

      <VersionListSummary loading={loading} meta={meta} visibleCount={versions.length} />

      <div className="data-table-viewport overflow-x-auto rounded-xl border border-border">
        <table className={dataTableClassName}>
          <thead className="border-b border-border bg-table-header text-xs text-text-secondary">
            <tr>
              <th className={dataTableHeadCellClassName}>نسخه</th>
              <th className={dataTableHeadCellClassName}>عنوان</th>
              <th className={dataTableHeadCellClassName}>وضعیت انتشار</th>
              <th className={dataTableHeadCellClassName}>وضعیت عملیاتی</th>
              <th className={dataTableHeadCellClassName}>تاریخ</th>
              <th className={dataTableHeadCellClassName}>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {loading && versions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-sm text-text-secondary">
                  در حال بارگذاری…
                </td>
              </tr>
            ) : versions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-sm text-text-secondary">
                  {hasActiveFilters
                    ? "نسخه‌ای با این جستجو و فیلترها پیدا نشد."
                    : "هنوز نسخه‌ای ثبت نشده است."}
                </td>
              </tr>
            ) : (
              versions.map((version) => (
                <VersionListRow
                  key={version.id}
                  version={version}
                  publishedVersionId={publishedVersionId}
                  operationalVersionId={operationalVersionId}
                  canCreateFromBase={canCreateFromBase}
                  canEditDraft={canEditDraft}
                  baseVersionLabel={
                    version.baseVersionId
                      ? baseVersionById.get(version.baseVersionId)
                      : undefined
                  }
                  onContinueDraft={() => onContinueDraft(version.id)}
                  onView={() => onView(version.id)}
                  onWorkflow={() => onWorkflow(version.id)}
                  onRestore={() => onRestore(version)}
                  canActivate={canActivate}
                  onActivate={() => onActivate(version)}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      <PaginationControls
        page={page}
        totalPages={totalPages}
        onPageChange={onPageChange}
        disabled={loading}
        summary={
          <span>
            {toFarsiNumber(String(meta.total))} نسخه
            {hasActiveFilters ? " (فیلترشده)" : ""}
          </span>
        }
      />
    </div>
  );
}

function VersionListFilters({
  statusFilter,
  onStatusFilterChange,
  companyRoleFilter,
  onCompanyRoleFilterChange,
}: {
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  companyRoleFilter: string;
  onCompanyRoleFilterChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <label className="block min-w-[10rem] flex-1 text-xs font-semibold text-text-secondary">
        وضعیت
        <Select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.currentTarget.value)}
          className="mt-1 h-10 w-full rounded-xl border border-border bg-input px-3 text-sm font-normal text-text-primary"
          aria-label="فیلتر وضعیت نسخه"
        >
          {STATUS_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      </label>
      <label className="block min-w-[10rem] flex-1 text-xs font-semibold text-text-secondary">
        نقش در شرکت
        <Select
          value={companyRoleFilter}
          onChange={(e) => onCompanyRoleFilterChange(e.currentTarget.value)}
          className="mt-1 h-10 w-full rounded-xl border border-border bg-input px-3 text-sm font-normal text-text-primary"
          aria-label="فیلتر نسخه عملیاتی یا رسمی"
        >
          {ROLE_FILTER_OPTIONS.map((opt) => (
            <option key={opt.value || "all"} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </Select>
      </label>
    </div>
  );
}

function VersionListSummary({
  loading,
  meta,
  visibleCount,
}: {
  loading: boolean;
  meta: OrgStructureVersionListMeta;
  visibleCount: number;
}) {
  return (
    <p className="text-xs text-text-secondary">
      {loading
        ? "در حال به‌روزرسانی فهرست…"
        : `${toFarsiNumber(String(visibleCount))} مورد در این صفحه از ${toFarsiNumber(String(meta.total))} نسخه`}
    </p>
  );
}

function VersionListRow({
  version,
  publishedVersionId,
  operationalVersionId,
  canCreateFromBase,
  canEditDraft,
  baseVersionLabel,
  onContinueDraft,
  onView,
  onWorkflow,
  onRestore,
  canActivate,
  onActivate,
}: {
  version: OrgStructureVersionMeta;
  publishedVersionId: string | null;
  operationalVersionId: string | null;
  canCreateFromBase: boolean;
  canEditDraft: boolean;
  baseVersionLabel?: OrgStructureVersionMeta;
  onContinueDraft: () => void;
  onView: () => void;
  onWorkflow: () => void;
  onRestore: () => void;
  canActivate: boolean;
  onActivate: () => void;
}) {
  const companyRole = versionCompanyRoleBadgeLabel(
    version,
    publishedVersionId,
    operationalVersionId,
  );
  const publishRoleBadge =
    companyRole && companyRole !== "عملیاتی جاری" ? companyRole : null;
  const operationalLabel = versionOperationalTableLabel(version, operationalVersionId);
  const showActivate =
    canActivate && versionIsActivatable(version);

  const showContinueDraft = version.status === "PROPOSED" && canEditDraft;

  const dateLabel = version.publishedAt
    ? `انتشار: ${formatPersianDate(version.publishedAt.slice(0, 10))}`
    : version.approvedAt
      ? `تأیید: ${formatPersianDate(version.approvedAt.slice(0, 10))}`
      : `ایجاد: ${formatPersianDate(version.createdAt.slice(0, 10))}`;

  return (
    <tr className="border-b border-border/60 hover:bg-background/30">
      <td className={`${dataTableBodyCellClassName} font-semibold tabular-nums`}>
        {toFarsiNumber(String(version.versionNumber))}
      </td>
      <td className={`${dataTableBodyCellClassName} max-w-xs text-start`}>
        <div className="font-medium text-text-primary">{version.title}</div>
        {publishRoleBadge ? (
          <span
            className={`mt-1 inline-flex rounded-md px-2 py-0.5 text-[10px] font-semibold ${
              publishRoleBadge === "رسمی جاری"
                ? "bg-primary/15 text-primary"
                : "bg-background text-text-secondary"
            }`}
          >
            {publishRoleBadge}
          </span>
        ) : null}
        {baseVersionLabel ? (
          <p className="mt-1 text-[11px] text-text-secondary">
            مبنا: نسخه {toFarsiNumber(String(baseVersionLabel.versionNumber))}
          </p>
        ) : null}
      </td>
      <td className={dataTableBodyCellClassName}>
        <span className={`text-xs font-semibold ${versionStatusClass(version.status)}`}>
          {orgStructureVersionStatusLabel[version.status] ?? version.status}
        </span>
      </td>
      <td className={dataTableBodyCellClassName}>
        <span
          className={`text-xs font-semibold ${
            operationalLabel === "عملیاتی جاری"
              ? "text-success"
              : operationalLabel === "غیرفعال"
                ? "text-text-secondary"
                : "text-text-secondary"
          }`}
        >
          {operationalLabel}
        </span>
      </td>
      <td className={`${dataTableBodyCellClassName} text-xs text-text-secondary`}>
        <span>{dateLabel}</span>
        {version.validFrom ? (
          <span className="mt-0.5 block text-[11px]">
            مصوبه: {formatPersianDate(version.validFrom)}
          </span>
        ) : null}
      </td>
      <td className={dataTableBodyCellClassName}>
        <div className={tableActionsClassName}>
          {showContinueDraft ? (
            <TableActionButton
              icon={PenLine}
              label="ادامه طراحی"
              tone="primary"
              onClick={onContinueDraft}
            />
          ) : null}
          <TableActionButton icon={Eye} label="مشاهده Snapshot" tone="neutral" onClick={onView} />
          {showActivate ? (
            <TableActionButton
              icon={Zap}
              label="فعال‌سازی ساختار عملیاتی"
              tone="primary"
              onClick={onActivate}
            />
          ) : null}
          <TableActionButton
            icon={ClipboardCheck}
            label="تأیید، انتشار و تاریخچه"
            tone="neutral"
            onClick={onWorkflow}
          />
          {canCreateFromBase ? (
            <TableActionButton
              icon={CopyPlus}
              label="نسخه جدید از این Snapshot"
              tone="neutral"
              onClick={onRestore}
            />
          ) : null}
        </div>
      </td>
    </tr>
  );
}