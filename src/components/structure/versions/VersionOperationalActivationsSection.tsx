import type { OrgStructureOperationalActivationItem } from "../../../lib/buildOrgStructureVersionTimeline";
import { formatPersianDate } from "../../../utils/persianDate";
import { LoaderCircle } from "lucide-react";

const operationLabel: Record<string, string> = {
  INITIAL: "اولین عملیاتی‌سازی",
  SWITCH: "تعویض",
  ROLLBACK: "بازگشت",
  REAPPLY: "بازاعمال",
};

export function VersionOperationalActivationsSection({
  items,
  loading,
  errorMessage,
}: {
  items: OrgStructureOperationalActivationItem[];
  loading?: boolean;
  errorMessage?: string | null;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" />
        در حال بارگذاری تاریخ عملیاتی‌سازی…
      </div>
    );
  }

  if (errorMessage) {
    return <p className="text-sm text-danger">{errorMessage}</p>;
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        رویداد عملیاتی‌سازی برای این نسخه ثبت نشده است.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="rounded-xl border border-border/80 bg-background/40 px-3 py-2 text-xs"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-bold text-text-primary">
              {item.operationType
                ? (operationLabel[item.operationType] ?? "عملیاتی‌سازی")
                : "عملیاتی‌سازی"}
            </span>
            <time dateTime={item.changedAt}>{formatPersianDate(item.changedAt)}</time>
          </div>
          {item.actorName ? (
            <p className="mt-1 text-text-secondary">انجام‌دهنده: {item.actorName}</p>
          ) : null}
          {item.structuralEffectiveFrom ? (
            <p className="text-text-secondary">
              تاریخ اجرای ساختاری: {formatPersianDate(item.structuralEffectiveFrom)}
            </p>
          ) : null}
          {item.skippedApply ? (
            <p className="text-warning">بدون اعمال مجدد روی جداول</p>
          ) : null}
          {item.note ? <p className="mt-1 text-text-secondary">{item.note}</p> : null}
        </li>
      ))}
    </ul>
  );
}