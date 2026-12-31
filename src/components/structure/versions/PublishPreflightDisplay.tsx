import { type ReactNode, useMemo, useState } from "react";
import { CheckCircle2, LoaderCircle } from "lucide-react";
import type { OrgStructurePublishPreflight } from "../../../lib/orgStructureVersionTypes";
import { formatPersianDate } from "../../../utils/persianDate";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import type { StructureStepId } from "../structureStepSearchParams";
import {
  presentOrgStructureConflict,
  userFacingApplyPlanScope,
  userFacingPolicyNote,
  type VersionConflictEditability,
} from "../../../lib/orgStructureVersionConflictUx";
import {
  conflictSearchText,
  mergePreflightConflictEntries,
  type PreflightListEntry,
} from "../../../lib/preflightConflictsListUx";
import { PreflightConflictDetailsRow } from "./PublishPreflightConflictCard";
import { Button } from "../../ui/Button";

function ApplyPlanSummary({
  plan,
  phase,
  applyFinal,
}: {
  plan: OrgStructurePublishPreflight["applyPlan"];
  phase: "PUBLISH" | "ACTIVATE";
  applyFinal: boolean;
}) {
  const rows = [
    { key: "orgLevels", label: "رده‌های سازمانی" },
    { key: "jobFamilies", label: "دسته‌های شغلی" },
    { key: "jobLevels", label: "سطوح شغلی" },
    { key: "jobs", label: "مشاغل" },
    { key: "departments", label: "واحدها" },
    { key: "positions", label: "پست‌ها" },
    { key: "positionRelations", label: "روابط مدیریتی پست" },
    { key: "positionJobLinks", label: "ارتباط ساختاری پست و شغل" },
  ] as const;

  const hasAny = rows.some((row) => {
    const block = plan[row.key as keyof typeof plan];
    return (
      (block?.upsert ?? 0) > 0 ||
      (block?.deactivate ?? 0) > 0 ||
      (block?.close ?? 0) > 0 ||
      (block?.orphanedInDatabase ?? 0) > 0
    );
  });
  if (!hasAny) {
    return null;
  }

  const planTitle = applyFinal
    ? "پیش‌بینی تغییرات هنگام عملیاتی‌سازی"
    : "پیش‌بینی هم‌خوانی با ساختار عملیاتی (هنوز اجرا نشده)";

  return (
    <details className="rounded-xl border border-border bg-background/40 p-3">
      <summary className="cursor-pointer text-sm font-bold text-text-primary">{planTitle}</summary>
      <p className="mt-2 text-xs leading-5 text-text-secondary">
        {phase === "ACTIVATE"
          ? "محاسبه با تاریخ امروز — همان مبنای اعمال روی ساختار عملیاتی شرکت."
          : "محاسبه با تاریخ امروز انجام شده است؛ تاریخ مصوبه فقط در مشخصات رسمی نسخه ثبت می‌شود."}
      </p>
      <ul className="mt-2 space-y-1 text-sm text-text-secondary">
        {rows.map((row) => {
          const block = plan[row.key as keyof typeof plan];
          if (!block) {
            return null;
          }
          const parts: string[] = [];
          if (row.key === "jobLevels") {
            if ((block.added ?? 0) > 0) {
              parts.push(`${toFarsiNumber(String(block.added))} ایجاد`);
            }
            if ((block.updated ?? 0) > 0) {
              parts.push(`${toFarsiNumber(String(block.updated))} به‌روزرسانی`);
            }
            if ((block.orphanedInDatabase ?? 0) > 0) {
              parts.push(
                `${toFarsiNumber(String(block.orphanedInDatabase))} مورد در پرونده تاریخی (بدون حذف خودکار)`,
              );
            }
          } else {
            if ((block.upsert ?? 0) > 0) {
              parts.push(`${toFarsiNumber(String(block.upsert))} هم‌خوان‌سازی`);
            }
            if ((block.deactivate ?? 0) > 0) {
              parts.push(`${toFarsiNumber(String(block.deactivate))} غیرفعال‌سازی`);
            }
            if ((block.close ?? 0) > 0) {
              parts.push(`${toFarsiNumber(String(block.close))} بستن رابطه`);
            }
          }
          if (parts.length === 0) {
            return null;
          }
          const policy = userFacingPolicyNote(block.policyNote);
          return (
            <li key={row.key}>
              {row.label}: {parts.join("، ")}
              {policy ? <span className="mt-1 block text-xs text-text-secondary">{policy}</span> : null}
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function PreflightCountsSummary({
  phase,
  criticalCount,
  warningCount,
  publicationReady,
}: {
  phase: "PUBLISH" | "ACTIVATE";
  criticalCount: number;
  warningCount: number;
  publicationReady: boolean;
}) {
  const phaseLabel = phase === "ACTIVATE" ? "عملیاتی‌سازی" : "انتشار";
  return (
    <motion2Box>
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <p className="font-bold text-text-primary">خلاصه بررسی</p>
        <p className="text-text-secondary">
          {toFarsiNumber(String(criticalCount))} مانع ·{" "}
          {toFarsiNumber(String(warningCount))} هشدار
        </p>
        <p className="text-xs text-text-secondary">
          وضعیت {phaseLabel}:{" "}
          <span className={publicationReady ? "font-semibold text-success" : "font-semibold text-warning"}>
            {publicationReady ? "امکان‌پذیر" : "متوقف"}
          </span>
        </p>
      </div>
    </motion2Box>
  );
}

function UnifiedPreflightConflictExplorer({
  entries,
  editability,
  phase,
  onNavigateDraftStep,
  onCreateVersionFromThis,
  onReturnForCorrection,
  onViewSnapshot,
}: {
  entries: PreflightListEntry[];
  editability: VersionConflictEditability;
  phase: "PUBLISH" | "ACTIVATE";
  onNavigateDraftStep?: (step: StructureStepId) => void;
  onCreateVersionFromThis?: () => void;
  onReturnForCorrection?: () => void;
  onViewSnapshot?: () => void;
}) {
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<"all" | "critical" | "warning">("all");
  const [kindFilter, setKindFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    let list = entries;
    if (severityFilter !== "all") {
      list = list.filter((entry) => entry.severity === severityFilter);
    }
    if (kindFilter !== "all") {
      list = list.filter((entry) => entry.conflict.kind === kindFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((entry) => conflictSearchText(entry.conflict, editability).includes(q));
    }
    return list;
  }, [entries, severityFilter, kindFilter, search, editability]);

  const kindOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of entries) {
      counts.set(entry.conflict.kind, (counts.get(entry.conflict.kind) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([kind, count]) => {
      const sample = entries.find((e) => e.conflict.kind === kind)?.conflict;
      let label = kind;
      if (sample) {
        try {
          label = presentOrgStructureConflict(sample, editability).title;
        } catch {
          label = sample.message?.slice(0, 40) || kind;
        }
      }
      return { kind, label, count };
    });
  }, [entries, editability]);

  if (entries.length === 0) {
    return null;
  }

  const phaseLabel = phase === "ACTIVATE" ? "عملیاتی‌سازی" : "انتشار";

  return (
    <section className="space-y-3 rounded-xl border border-border bg-background/30 p-4">
      <header className="space-y-1">
        <h4 className="text-sm font-bold text-text-primary">فهرست موانع و هشدارها</h4>
        <p className="text-xs leading-6 text-text-secondary">
          همهٔ موارد در یک لیست است — هر ردیف را باز کنید تا جزئیات و راهنمای رفع را ببینید. موارد
          «مانع {phaseLabel}» باید پس از بازگرداندن نسخه برای اصلاح در طراحی ساختار برطرف شوند.
        </p>
      </header>

      <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <input
          type="search"
          className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm"
          placeholder="جستجو در فهرست…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="rounded-xl border border-border bg-surface px-3 py-2 text-sm"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as "all" | "critical" | "warning")}
        >
          <option value="all">همهٔ سطح‌ها</option>
          <option value="critical">فقط موانع انتشار</option>
          <option value="warning">فقط هشدارها</option>
        </select>
        <select
          className="min-w-[12rem] rounded-xl border border-border bg-surface px-3 py-2 text-sm"
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value)}
        >
          <option value="all">همهٔ انواع مشکل</option>
          {kindOptions.map((opt) => (
            <option key={opt.kind} value={opt.kind}>
              {opt.label} ({toFarsiNumber(String(opt.count))})
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-text-secondary">
        نمایش {toFarsiNumber(String(filtered.length))} از {toFarsiNumber(String(entries.length))} مورد
      </p>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface px-3 py-4 text-sm text-text-secondary">
          با فیلتر یا عبارت جستجوی فعلی موردی نیست.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="max-h-[min(36rem,65vh)] overflow-y-auto overscroll-contain">
            {filtered.map((entry, index) => (
              <PreflightConflictDetailsRow
                key={`${entry.severity}-${entry.conflict.kind}-${index}-${entry.conflict.employeeName ?? ""}-${entry.conflict.positionTitle ?? ""}-${entry.conflict.jobTitle ?? ""}`}
                conflict={entry.conflict}
                severity={entry.severity}
                editability={editability}
                defaultOpen={entry.severity === "critical" && index < 2}
                onNavigateDraftStep={onNavigateDraftStep}
                onCreateVersionFromThis={onCreateVersionFromThis}
                onReturnForCorrection={onReturnForCorrection}
                onViewSnapshot={onViewSnapshot}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function PreflightStatusSummary({
  phase,
  loading,
  error,
  preflight,
  awaitingRun,
  onRetry,
  errorMessage,
}: {
  phase: "PUBLISH" | "ACTIVATE";
  loading?: boolean;
  error?: boolean;
  preflight: OrgStructurePublishPreflight | null;
  awaitingRun?: boolean;
  onRetry?: () => void;
  errorMessage?: string;
}) {
  const label =
    phase === "ACTIVATE" ? "بررسی قبل از عملیاتی‌سازی" : "بررسی قبل از انتشار";

  if (loading) {
    return (
      <motion2Box role="status">
        <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden />
        <p className="text-sm text-text-secondary">در حال بررسی ساختار نسخه…</p>
      </motion2Box>
    );
  }
  if (error) {
    return (
      <motion2Box tone="danger">
        <p className="text-sm font-semibold text-danger">
          {errorMessage ?? `${label} انجام نشد.`}
        </p>
        {onRetry ? (
          <Button type="button" variant="secondary" className="mt-2 h-9 text-xs" onClick={onRetry}>
            تلاش مجدد
          </Button>
        ) : null}
      </motion2Box>
    );
  }
  if (awaitingRun && !preflight) {
    return (
      <motion2Box>
        <p className="text-sm text-text-secondary">
          برای بررسی آمادگی نسخه، پنل اقدام را باز نگه دارید تا {label} اجرا شود.
        </p>
      </motion2Box>
    );
  }
  if (!preflight) {
    return null;
  }

  const blocking = preflight.critical.length;
  if (blocking > 0) {
    return (
      <motion2Box tone="danger">
        <p className="text-sm font-semibold text-danger">
          {phase === "ACTIVATE"
            ? `برای عملیاتی‌سازی، ابتدا ${toFarsiNumber(String(blocking))} مشکل را برطرف کنید.`
            : `برای انتشار، ابتدا ${toFarsiNumber(String(blocking))} مشکل را برطرف کنید.`}
        </p>
      </motion2Box>
    );
  }

  return (
    <motion2Box tone="success">
      <CheckCircle2 className="size-4 text-success" aria-hidden />
      <p className="text-sm font-semibold text-success">
        {phase === "ACTIVATE"
          ? "مشکل مانع عملیاتی‌سازی گزارش نشد."
          : "نسخه برای انتشار آماده است."}
      </p>
      {preflight.warnings.length > 0 ? (
        <p className="text-xs text-text-secondary">
          {toFarsiNumber(String(preflight.warnings.length))} هشدار را قبل از ادامه بخوانید.
        </p>
      ) : null}
    </motion2Box>
  );
}

function motion2Box({
  children,
  tone,
  role,
}: {
  children: React.ReactNode;
  tone?: "danger" | "success";
  role?: string;
}) {
  const shell =
    tone === "danger"
      ? "border-danger/30 bg-danger/5"
      : tone === "success"
        ? "border-success/30 bg-success/5"
        : "border-border bg-background/50";
  return (
    <div
      className={`flex flex-wrap items-start gap-2 rounded-xl border px-3 py-2.5 ${shell}`}
      role={role}
    >
      {children}
    </div>
  );
}

export function PublishPreflightDisplay({
  preflight,
  loading,
  error,
  footer,
  phase = "PUBLISH",
  versionStatus,
  canCreateVersion = false,
  canReturnForCorrection = false,
  suppressCorrectionCtas = false,
  enableConflictExplorer = false,
  awaitingRun,
  onNavigateDraftStep,
  onCreateVersionFromThis,
  onReturnForCorrection,
  onViewSnapshot,
  onRetry,
  errorMessage,
}: {
  preflight: OrgStructurePublishPreflight | null;
  loading?: boolean;
  error?: boolean;
  footer?: ReactNode;
  phase?: "PUBLISH" | "ACTIVATE";
  versionStatus: string;
  canCreateVersion?: boolean;
  canReturnForCorrection?: boolean;
  /** CTA اصلاح در کارت/banner تکرار نشود (سطح صفحه). */
  suppressCorrectionCtas?: boolean;
  enableConflictExplorer?: boolean;
  awaitingRun?: boolean;
  onNavigateDraftStep?: (step: StructureStepId) => void;
  onCreateVersionFromThis?: () => void;
  onReturnForCorrection?: () => void;
  onViewSnapshot?: () => void;
  onRetry?: () => void;
  errorMessage?: string;
}) {
  const resolvedPhase = preflight?.preflightPhase ?? phase;
  const hideCorrection = suppressCorrectionCtas;
  const correctionHandler = hideCorrection ? undefined : onReturnForCorrection;

  const effectiveIso =
    resolvedPhase === "ACTIVATE"
      ? preflight?.structuralEffectiveFrom ?? preflight?.applyEffectiveAsOf
      : preflight?.applyEffectiveAsOf ?? preflight?.version.validFrom;

  const decreeIso =
    preflight?.decreeValidFrom ??
    preflight?.effectiveDatePolicy?.decreeValidFrom?.dateIso ??
    null;

  const scopeText = userFacingApplyPlanScope(preflight?.applyPlanScope);

  const criticalCount = preflight?.critical.length ?? 0;
  const warningCount = preflight?.warnings.length ?? 0;

  const conflictEntries = useMemo(
    () =>
      preflight
        ? mergePreflightConflictEntries(preflight.critical, preflight.warnings)
        : [],
    [preflight],
  );

  const editabilityStable = useMemo(
    () => ({
      versionStatus,
      canCreateVersion,
      canReturnForCorrection: hideCorrection ? false : canReturnForCorrection,
      hideCorrectionNavigation: hideCorrection,
    }),
    [versionStatus, canCreateVersion, canReturnForCorrection, hideCorrection],
  );

  return (
    <div className="space-y-4">
      <PreflightStatusSummary
        phase={resolvedPhase}
        loading={loading}
        error={error}
        preflight={preflight}
        awaitingRun={awaitingRun}
        onRetry={onRetry}
        errorMessage={errorMessage}
      />

      {preflight && !loading ? (
        <PreflightCountsSummary
          phase={resolvedPhase}
          criticalCount={criticalCount}
          warningCount={warningCount}
          publicationReady={criticalCount === 0}
        />
      ) : null}

      {preflight && !loading ? (
        <div className="space-y-1 text-xs leading-5 text-text-secondary">
          <p>
            <span className="font-semibold text-text-primary">
              {resolvedPhase === "ACTIVATE"
                ? "بررسی قبل از عملیاتی‌سازی"
                : "بررسی قبل از انتشار"}
            </span>
            {effectiveIso ? (
              <>
                {" "}
                — مبنای محاسبه:{" "}
                <span className="text-text-primary">{formatPersianDate(effectiveIso)}</span>
              </>
            ) : null}
          </p>
          {decreeIso ? (
            <p>
              تاریخ مصوبه:{" "}
              <span className="text-text-primary">{formatPersianDate(decreeIso)}</span>
              {" — "}
              فقط در مشخصات رسمی نسخه ثبت می‌شود.
            </p>
          ) : null}
          {scopeText ? <p>{scopeText}</p> : null}
        </div>
      ) : null}

      {preflight && !loading && conflictEntries.length > 0 ? (
        <UnifiedPreflightConflictExplorer
          entries={conflictEntries}
          editability={editabilityStable}
          phase={resolvedPhase}
          onNavigateDraftStep={onNavigateDraftStep}
          onCreateVersionFromThis={onCreateVersionFromThis}
          onReturnForCorrection={correctionHandler}
          onViewSnapshot={onViewSnapshot}
        />
      ) : null}

      {preflight && !loading ? (
        <>
          <ApplyPlanSummary
            plan={preflight.applyPlan}
            phase={resolvedPhase}
            applyFinal={resolvedPhase === "ACTIVATE"}
          />
        </>
      ) : null}

      {footer}
    </div>
  );
}