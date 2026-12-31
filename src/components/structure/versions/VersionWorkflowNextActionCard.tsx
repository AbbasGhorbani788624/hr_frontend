import { AlertTriangle, CheckCircle2, LoaderCircle } from "lucide-react";
import type { ApprovedPublishGateState } from "../../../lib/versionWorkflowUx";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { Button } from "../../ui/Button";

export function VersionWorkflowNextActionCard({
  lifecycleLabel,
  publishGate,
  criticalCount,
  warningCount,
  canReturnForCorrection,
  canPublish,
  onReturnForCorrection,
  onOpenPublish,
  onViewSnapshot,
  onRetryPreflight,
  partialApproveDetail,
  publishPanelOpen,
  onClosePublishPanel,
  workflowCapabilitiesLoading,
}: {
  lifecycleLabel: string;
  publishGate: ApprovedPublishGateState;
  criticalCount: number;
  warningCount: number;
  canReturnForCorrection: boolean;
  canPublish: boolean;
  onReturnForCorrection: () => void;
  onOpenPublish: () => void;
  onViewSnapshot: () => void;
  onRetryPreflight: () => void;
  partialApproveDetail?: string | null;
  publishPanelOpen: boolean;
  onClosePublishPanel: () => void;
  workflowCapabilitiesLoading: boolean;
}) {
  if (publishGate === "idle") {
    return null;
  }

  const publicationStatusLabel =
    publishGate === "loading"
      ? "در حال بررسی…"
      : publishGate === "error"
        ? "نامشخص"
        : publishGate === "blocked"
          ? "مسدود"
          : "آماده";

  const shellClass =
    publishGate === "blocked"
      ? "border-warning/40 bg-warning/[0.07]"
      : publishGate === "ready"
        ? "border-primary/30 bg-primary/[0.06]"
        : publishGate === "error"
          ? "border-danger/30 bg-danger/[0.06]"
          : "border-border bg-background/40";

  return (
    <div className={`rounded-xl border p-4 ${shellClass}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-semibold text-text-secondary">اقدام بعدی</p>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-text-secondary">چرخه عمر:</span>
            <span className="font-bold text-text-primary">{lifecycleLabel}</span>
            <span className="text-text-secondary" aria-hidden>
              ·
            </span>
            <span className="text-text-secondary">انتشار:</span>
            <span
              className={`font-bold ${
                publishGate === "blocked"
                  ? "text-warning"
                  : publishGate === "ready"
                    ? "text-success"
                    : publishGate === "error"
                      ? "text-danger"
                      : "text-text-primary"
              }`}
            >
              {publicationStatusLabel}
            </span>
            {publishGate === "blocked" && criticalCount > 0 ? (
              <>
                <span className="text-text-secondary" aria-hidden>
                  ·
                </span>
                <span className="text-xs text-text-secondary">
                  {toFarsiNumber(String(criticalCount))} مانع ساختاری
                </span>
              </>
            ) : null}
          </div>
        </div>
        {publishGate === "loading" ? (
          <LoaderCircle className="size-5 shrink-0 animate-spin text-primary" aria-hidden />
        ) : publishGate === "ready" ? (
          <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
        ) : publishGate === "blocked" ? (
          <AlertTriangle className="size-5 shrink-0 text-warning" aria-hidden />
        ) : null}
      </div>

      {partialApproveDetail ? (
        <p className="mt-3 text-sm leading-6 text-text-secondary">{partialApproveDetail}</p>
      ) : null}

      {publishGate === "loading" ? (
        <p className="mt-3 text-sm leading-6 text-text-secondary">
          در حال بررسی ساختار نسخه برای انتشار. لطفاً چند لحظه صبر کنید.
        </p>
      ) : null}

      {publishGate === "error" ? (
        <>
          <p className="mt-3 text-sm leading-6 text-text-secondary">
            دریافت نتیجهٔ بررسی قبل از انتشار ناموفق بود. تا مشخص شدن وضعیت، انتشار از اینجا در
            دسترس نیست.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button" variant="primary" onClick={onRetryPreflight}>
              تلاش مجدد بررسی
            </Button>
            <Button type="button" variant="secondary" onClick={onViewSnapshot}>
              مشاهده نسخه ثبت‌شده
            </Button>
          </div>
        </>
      ) : null}

      {publishGate === "blocked" ? (
        <>
          <p className="mt-3 text-sm leading-6 text-text-secondary">
            تأیید قبلی در تاریخچه حفظ می‌شود. برای اصلاح محتوا، نسخه را برای اصلاح بازگردانید؛ پس از
            اصلاح، <strong className="font-semibold text-text-primary">تأیید مجدد</strong> لازم است.
            تا رفع موانع، انتشار ممکن نیست.
          </p>
          {warningCount > 0 ? (
            <p className="mt-2 text-xs text-text-secondary">
              همچنین {toFarsiNumber(String(warningCount))} مورد هشدار برای مرور وجود دارد.
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {canReturnForCorrection ? (
              <Button type="button" variant="primary" onClick={onReturnForCorrection}>
                بازگرداندن برای اصلاح
              </Button>
            ) : null}
            <Button type="button" variant="secondary" onClick={onViewSnapshot}>
              مشاهده نسخه ثبت‌شده
            </Button>
          </div>
        </>
      ) : null}

      {publishGate === "ready" && canPublish ? (
        <>
          <p className="mt-3 text-sm leading-6 text-text-secondary">
            بررسی قبل از انتشار بدون مانع ساختاری است.
            {warningCount > 0
              ? ` ${toFarsiNumber(String(warningCount))} هشدار را قبل از انتشار بخوانید.`
              : " می‌توانید انتشار رسمی را انجام دهید."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {!publishPanelOpen ? (
              <Button
                type="button"
                variant="primary"
                disabled={workflowCapabilitiesLoading}
                onClick={onOpenPublish}
              >
                انتشار نسخه
              </Button>
            ) : (
              <Button type="button" variant="secondary" onClick={onClosePublishPanel}>
                بستن پنل انتشار
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={onViewSnapshot}>
              مشاهده نسخه ثبت‌شده
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}