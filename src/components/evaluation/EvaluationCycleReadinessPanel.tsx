import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type {
  EvaluationActivationReadiness,
  EvaluationRelationship,
} from "../../evaluation/api";
import {
  evaluationCycleStatusLabels,
  evaluationRelationshipLabels,
} from "../../evaluation/evaluationRelationshipLabels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

export function activationReadinessBadgeLabel(
  readiness: EvaluationActivationReadiness,
) {
  if (readiness.canActivate) {
    return "آمادهٔ فعال‌سازی";
  }
  if (readiness.cycleStatus !== "DRAFT") {
    return evaluationCycleStatusLabels[readiness.cycleStatus];
  }
  return "نیازمند تکمیل";
}

function ReadinessItem({
  ready,
  label,
  action,
  severity = "warning",
}: {
  ready: boolean;
  label: string;
  action?: ReactNode;
  severity?: "warning" | "error";
}) {
  const pendingTone =
    severity === "error"
      ? "bg-danger/10 text-danger"
      : "bg-warning/10 text-warning";
  return (
    <li className="flex items-start gap-2 text-xs">
      <span
        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
          ready ? "bg-success/10 text-success" : pendingTone
        }`}
      >
        {ready ? (
          <Check className="size-3" aria-hidden="true" />
        ) : (
          <span className="text-[10px] font-bold leading-none" aria-hidden="true">
            !
          </span>
        )}
      </span>
      <span className="text-text-secondary">
        {label}
        {action ? <span className="mr-2 inline">{action}</span> : null}
      </span>
    </li>
  );
}

type EvaluationCycleReadinessPanelProps = {
  cycleId?: string | null;
  localAssignmentReady: boolean;
  localValidCount: number;
  localIncompleteCount: number;
  readiness?: EvaluationActivationReadiness | null;
  readinessLoading?: boolean;
  localFormTemplateRelationships?: string[];
  formTemplateByRelationship?: Record<string, string>;
  relationship?: string;
  enabledRelationships?: string[];
  pendingAssignmentRelationships?: EvaluationRelationship[];
  formSelectionError?: boolean;
  scopeReady?: boolean;
  cycleFormPreviewReady?: boolean;
  cycleFormActivationReady?: boolean;
};

export function EvaluationCycleReadinessPanel({
  cycleId,
  localAssignmentReady,
  localValidCount,
  localIncompleteCount,
  readiness,
  readinessLoading,
  localFormTemplateRelationships = [],
  formTemplateByRelationship = {},
  relationship,
  enabledRelationships = [],
  pendingAssignmentRelationships = [],
  formSelectionError = false,
  scopeReady = false,
  cycleFormPreviewReady = false,
  cycleFormActivationReady = false,
}: EvaluationCycleReadinessPanelProps) {
  const assignmentStatusLabel = (() => {
    if (localAssignmentReady) {
      return `${toFarsiNumber(String(localValidCount))} تخصیص معتبر در فرم`;
    }
    if (localIncompleteCount > 0) {
      return `${toFarsiNumber(String(localIncompleteCount))} تخصیص ناقص در همین روش — بازبینی کنید`;
    }
    if (pendingAssignmentRelationships.length > 0) {
      const labels = pendingAssignmentRelationships
        .map((rel) => evaluationRelationshipLabels[rel] ?? rel)
        .join("، ");
      return `برای ${labels} هنوز تخصیص معتبر در فرم نیست — تب همان روش را باز کنید، دامنه را ببینید و منتظر پر شدن جدول تخصیص بمانید`;
    }
    if (!scopeReady) {
      return "در بخش «دامنه در سازمان» حداقل یک واحد یا فرد انتخاب کنید تا تخصیص‌ها محاسبه شوند";
    }
    if (!cycleFormPreviewReady) {
      return "نام دوره مدیریت عملکرد و تاریخ شروع را وارد کنید تا پیشنهاد تخصیص ساخته شود (هدف می‌تواند جداگانه تکمیل شود)";
    }
    if (!cycleFormActivationReady) {
      return "پیشنهاد تخصیص آماده می‌شود؛ برای فعال‌سازی، پایان دوره، مهلت سه فاز و هدف دوره مدیریت عملکرد (تا ۵۰۰ کاراکتر) را هم تکمیل کنید";
    }
    return "دامنه انتخاب شده؛ در حال آماده‌سازی پیشنهاد تخصیص در جدول بالا";
  })();
  return (
    <section
      className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
      aria-labelledby="compose-readiness-heading"
    >
      <h3
        id="compose-readiness-heading"
        className="text-sm font-bold text-text-primary"
      >
        آمادگی فعال‌سازی
      </h3>
      <p className="mt-1 text-xs leading-5 text-text-secondary">
        {enabledRelationships.length > 1
          ? `روش‌های فعال: ${enabledRelationships
              .map((rel) => evaluationRelationshipLabels[rel] ?? rel)
              .join("، ")}. برای هر روش تخصیص و (در صورت نیاز) فرم جدا تنظیم کنید.`
          : relationship === "TOP_DOWN"
            ? "برای «ارزیابی توسط مدیر» فرم جدا لازم نیست؛ تخصیص‌ها را کامل کنید و دوره را فعال کنید."
            : "برای روش‌های دیگر، فرم ارزیابی را انتخاب کنید و تخصیص‌ها را کامل کنید، سپس دوره را فعال کنید."}
      </p>
      <ul className="mt-4 space-y-2">
        {relationship === "TOP_DOWN" ? (
          <ReadinessItem
            ready
            label="برای «ارزیابی توسط مدیر» انتخاب فرم لازم نیست"
          />
        ) : null}
        <ReadinessItem
          ready={localAssignmentReady}
          label={assignmentStatusLabel}
        />
        {pendingAssignmentRelationships.length > 0
          ? pendingAssignmentRelationships.map((rel) => (
              <ReadinessItem
                key={`pending-assign-${rel}`}
                ready={false}
                severity="error"
                label={`روش «${evaluationRelationshipLabels[rel] ?? rel}»: تخصیص معتبر ثبت نشده — تب بالا را باز کنید`}
              />
            ))
          : null}
        {localFormTemplateRelationships.length > 0
          ? localFormTemplateRelationships.map((rel) => {
              const picked = Boolean(formTemplateByRelationship[rel]);
              return (
                <ReadinessItem
                  key={rel}
                  ready={picked}
                  severity={picked ? "warning" : "error"}
                  label={
                    picked
                      ? `فرم ${evaluationRelationshipLabels[rel] ?? rel} انتخاب شده`
                      : `برای ${evaluationRelationshipLabels[rel] ?? rel} یک فرم از فهرست بالا انتخاب کنید`
                  }
                />
              );
            })
          : null}
        {cycleId && readinessLoading ? (
          <li className="text-xs text-text-secondary">در حال بررسی قالب‌ها…</li>
        ) : cycleId && readiness ? (
          <>
            <ReadinessItem
              ready={readiness.assignmentCount > 0}
              label={
                readiness.assignmentCount > 0
                  ? `${toFarsiNumber(String(readiness.assignmentCount))} تخصیص ذخیره‌شده روی سرور`
                  : "با فعال‌سازی دوره، تخصیص‌ها ثبت می‌شوند"
              }
            />
            {(readiness.missingEnabledAssignmentRelationships ?? []).map(
              (rel) => (
                <ReadinessItem
                  key={`missing-${rel}`}
                  ready={false}
                  severity="error"
                  label={`برای «${evaluationRelationshipLabels[rel] ?? rel}» هنوز تخصیصی ثبت نشده است`}
                />
              ),
            )}
            {readiness.requiredRelationships.map((relationship) => {
              const template = readiness.templatesByRelationship[relationship];
              const templateReady = Boolean(template?.ready);
              return (
                <ReadinessItem
                  key={relationship}
                  ready={templateReady}
                  label={
                    templateReady
                      ? `قالب ${evaluationRelationshipLabels[relationship] ?? relationship} آماده است`
                      : `برای ${evaluationRelationshipLabels[relationship] ?? relationship} فرم فعال در این دوره انتخاب نشده`
                  }
                  action={
                    templateReady ? undefined : (
                      <Link
                        to="/evaluation/templates"
                        className="font-semibold text-primary hover:underline"
                      >
                        کتابخانهٔ قالب‌ها
                      </Link>
                    )
                  }
                />
              );
            })}
          </>
        ) : null}
      </ul>
      {formSelectionError ? (
        <p
          className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-xs font-semibold text-danger"
          role="alert"
        >
          فرم ارزیابی انتخاب نشده — بدون آن فعال‌سازی ممکن نیست.
        </p>
      ) : null}
      {readiness && cycleId ? (
        <p
          className={`mt-4 rounded-lg px-3 py-2 text-xs font-semibold ${
            readiness.canActivate
              ? "bg-success/10 text-success"
              : readiness.cycleStatus !== "DRAFT"
                ? "bg-background text-text-secondary"
                : "bg-warning/10 text-warning"
          }`}
          role="status"
        >
          {readiness.canActivate
            ? "دوره آمادهٔ فعال‌سازی است."
            : readiness.cycleStatus !== "DRAFT"
              ? "این دوره قبلاً فعال شده است."
              : "هنوز برای فعال‌سازی آماده نیست — موارد علامت‌دار را تکمیل کنید."}
        </p>
      ) : null}
    </section>
  );
}