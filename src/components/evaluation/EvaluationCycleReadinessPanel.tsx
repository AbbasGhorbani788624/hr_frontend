import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { EvaluationActivationReadiness } from "../../evaluation/api";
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
}: {
  ready: boolean;
  label: string;
  action?: ReactNode;
}) {
  return (
    <li className="flex items-start gap-2 text-xs">
      <span
        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full ${
          ready ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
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
};

export function EvaluationCycleReadinessPanel({
  cycleId,
  localAssignmentReady,
  localValidCount,
  localIncompleteCount,
  readiness,
  readinessLoading,
}: EvaluationCycleReadinessPanelProps) {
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
        {readiness && readiness.requiredRelationships.length > 0
          ? "قبل از فعال‌سازی، تخصیص‌های ثبت‌شده و قالبِ هر روشی که در تخصیص‌ها استفاده شده باید آماده باشد."
          : "برای «از بالا به پایین» قالب فرم لازم نیست؛ دوره باید پیش‌نویس باشد و حداقل یک تخصیص کامل روی سرور ثبت شده باشد."}
      </p>
      <ul className="mt-4 space-y-2">
        {readiness ? (
          <ReadinessItem
            ready={readiness.cycleStatus === "DRAFT"}
            label={
              readiness.cycleStatus === "DRAFT"
                ? "دوره در وضعیت پیش‌نویس است"
                : `دوره «${evaluationCycleStatusLabels[readiness.cycleStatus]}» است — فقط پیش‌نویس قابل فعال‌سازی است`
            }
          />
        ) : null}
        <ReadinessItem
          ready={localAssignmentReady}
          label={
            localAssignmentReady
              ? `${toFarsiNumber(String(localValidCount))} تخصیص معتبر در فرم`
              : localIncompleteCount > 0
                ? `${toFarsiNumber(String(localIncompleteCount))} تخصیص ناقص — بازبینی کنید`
                : "دامنه را انتخاب کنید تا تخصیص‌ها محاسبه شوند"
          }
        />
        {!cycleId ? (
          <ReadinessItem
            ready={false}
            label="پس از اولین «ذخیرهٔ پیش‌نویس»، وضعیت قالب‌های دوره اینجا نمایش داده می‌شود"
          />
        ) : readinessLoading ? (
          <li className="text-xs text-text-secondary">در حال بررسی قالب‌ها…</li>
        ) : readiness ? (
          <>
            <ReadinessItem
              ready={readiness.assignmentCount > 0}
              label={
                readiness.assignmentCount > 0
                  ? `${toFarsiNumber(String(readiness.assignmentCount))} تخصیص ذخیره‌شده روی سرور`
                  : "هنوز تخصیصی روی سرور ثبت نشده — پیش‌نویس را ذخیره کنید"
              }
            />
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
                      : `قالب ${evaluationRelationshipLabels[relationship] ?? relationship} منتشر نشده`
                  }
                  action={
                    templateReady ? undefined : (
                      <Link
                        to={`/evaluation/templates?relationship=${encodeURIComponent(relationship)}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        ساخت قالب
                      </Link>
                    )
                  }
                />
              );
            })}
          </>
        ) : null}
      </ul>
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
            ? "دوره از نظر سیستم آمادهٔ فعال‌سازی است."
            : readiness.cycleStatus !== "DRAFT"
              ? "این دوره دیگر پیش‌نویس نیست؛ فعال‌سازی مجدد لازم نیست."
              : "هنوز برای فعال‌سازی آماده نیست — موارد علامت‌دار را تکمیل کنید."}
        </p>
      ) : null}
    </section>
  );
}