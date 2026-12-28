import type { ReactNode } from "react";
import type {
  OrgStructurePublishPreflight,
  PublishPreflightConflict,
} from "../../../lib/orgStructureVersionTypes";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

function ConflictList({
  title,
  items,
  tone,
}: {
  title: string;
  items: PublishPreflightConflict[];
  tone: "critical" | "warning";
}) {
  if (items.length === 0) {
    return null;
  }
  const box =
    tone === "critical"
      ? "border-danger/40 bg-danger/5"
      : "border-warning/40 bg-warning/5";
  const heading = tone === "critical" ? "text-danger" : "text-warning";
  return (
    <div className={`rounded-xl border p-3 ${box}`}>
      <p className={`text-sm font-bold ${heading}`}>{title}</p>
      <ul className="mt-2 list-disc pr-5 text-sm text-text-secondary">
        {items.map((c, i) => (
          <li key={`${c.kind}-${i}`}>{c.message}</li>
        ))}
      </ul>
    </div>
  );
}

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
    { key: "positionRelations", label: "روابط پست" },
    { key: "positionJobLinks", label: "پیوند پست–شغل (ساختاری)" },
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
    ? "برنامه اعمال روی ساختار عملیاتی (مرجع فعال‌سازی)"
    : "برآورد برنامه اعمال (پیش از انتشار رسمی)";
  return (
    <section className="rounded-xl border border-border bg-background/50 p-3">
      <p className="text-sm font-bold text-text-primary">{planTitle}</p>
      <p className="mt-1 text-xs text-text-secondary">
        {phase === "ACTIVATE"
          ? "محاسبه بر اساس تاریخ جاری — همان مبنای اجرای Apply."
          : "محاسبه بر اساس تاریخ جاری (همان منطق عملیاتی‌سازی)؛ تاریخ مصوبه فقط متادیتا است."}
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
                `${toFarsiNumber(String(block.orphanedInDatabase))} یتیم در DB (بدون حذف/غیرفعال)`,
              );
            }
          } else {
            if ((block.upsert ?? 0) > 0) {
              parts.push(`${toFarsiNumber(String(block.upsert))} هم‌راستاسازی/به‌روزرسانی`);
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
          return (
            <li key={row.key}>
              {row.label}: {parts.join("، ")}
              {(row.key === "jobLevels" || row.key === "positionJobLinks") && block.policyNote ? (
                <span className="mt-1 block text-xs text-text-secondary">{block.policyNote}</span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function PublishPreflightDisplay({
  preflight,
  loading,
  footer,
  phase = "PUBLISH",
}: {
  preflight: OrgStructurePublishPreflight | null;
  loading?: boolean;
  footer?: ReactNode;
  phase?: "PUBLISH" | "ACTIVATE";
}) {
  if (loading) {
    return (
      <p className="text-sm text-text-secondary">
        {phase === "ACTIVATE"
          ? "در حال بررسی پیش از فعال‌سازی…"
          : "در حال بررسی پیش از انتشار…"}
      </p>
    );
  }
  if (!preflight) {
    return null;
  }

  const resolvedPhase = preflight.preflightPhase ?? phase;
  const effectiveLabel =
    resolvedPhase === "ACTIVATE"
      ? preflight.structuralEffectiveFrom ?? preflight.applyEffectiveAsOf
      : preflight.applyEffectiveAsOf ?? preflight.version.validFrom;

  const assignmentWarnings = preflight.warnings.filter((w) =>
    [
      "POSITION_DEPARTMENT_WILL_CHANGE",
      "POSITION_JOB_LINK_NOT_IN_SNAPSHOT",
    ].includes(w.kind),
  );
  const managementNotes = preflight.warnings.filter(
    (w) => !assignmentWarnings.includes(w),
  );

  return (
    <div className="space-y-3">
      <p className="text-xs text-text-secondary">
        {resolvedPhase === "ACTIVATE" ? (
          <>
            <span className="font-medium text-text-primary">پیش‌پرواز عملیاتی‌سازی</span>
            {effectiveLabel ? (
              <> — تاریخ مبنای برنامه اعمال: {toFarsiNumber(effectiveLabel)}</>
            ) : null}
          </>
        ) : (
          <>
            <span className="font-medium text-text-primary">پیش‌پرواز انتشار</span>
            {effectiveLabel ? (
              <> — تاریخ مبنای برآورد: {toFarsiNumber(effectiveLabel)}</>
            ) : null}
          </>
        )}
      </p>
      {preflight.decreeValidFrom ||
      preflight.effectiveDatePolicy?.decreeValidFrom?.dateIso ? (
        <p className="text-xs text-text-secondary">
          تاریخ مصوبه (decree):{" "}
          {toFarsiNumber(
            String(
              preflight.decreeValidFrom ??
                preflight.effectiveDatePolicy?.decreeValidFrom?.dateIso ??
                "",
            ),
          )}
          {" — "}
          فقط شناسنامه رسمی؛ اعمال عملیاتی در روز عملیاتی‌سازی.
        </p>
      ) : null}
      {preflight.applyPlanScope ? (
        <p className="text-xs text-text-secondary">{preflight.applyPlanScope}</p>
      ) : null}
      <ConflictList
        title={
          resolvedPhase === "ACTIVATE"
            ? "تعارض‌های بحرانی (فعال‌سازی مسدود است)"
            : "تعارض‌های بحرانی (انتشار مسدود است)"
        }
        items={preflight.critical}
        tone="critical"
      />
      <ConflictList title="هشدارها" items={managementNotes} tone="warning" />
      {assignmentWarnings.length > 0 ? (
        <ConflictList
          title="انتساب‌های کارکنان / پیوند پست–شغل (نیازمند توجه)"
          items={assignmentWarnings}
          tone="warning"
        />
      ) : null}
      <ApplyPlanSummary
        plan={preflight.applyPlan}
        phase={resolvedPhase}
        applyFinal={resolvedPhase === "ACTIVATE"}
      />
      {preflight.critical.length === 0 && preflight.warnings.length === 0 ? (
        <p className="rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm text-success">
          {resolvedPhase === "ACTIVATE"
            ? "تعارض بحرانی گزارش نشد؛ پس از تأیید می‌توانید عملیاتی کنید."
            : "تعارض بحرانی گزارش نشد؛ پس از تأیید می‌توانید منتشر کنید."}
        </p>
      ) : null}
      {footer}
    </div>
  );
}