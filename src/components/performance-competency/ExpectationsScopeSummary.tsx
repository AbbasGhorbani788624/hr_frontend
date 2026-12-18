import { profileViewLabelForScope } from "./expectationsScopeCopy";
import { scopeTitleForHub } from "./expectationsBreadcrumbLabels";
import type { OrgScope } from "./types";

type ExpectationsScopeSummaryProps = {
  scope: OrgScope;
  ownerLabel: string;
  profileStatus: string | null;
  profileLoading: boolean;
};

export function ExpectationsScopeSummary({
  scope,
  ownerLabel,
  profileStatus,
  profileLoading,
}: ExpectationsScopeSummaryProps) {
  const scopeTitle = scopeTitleForHub(scope);

  return (
    <div
      className="mt-4 flex flex-col gap-2 rounded-xl border border-border bg-background/80 p-3 sm:flex-row sm:items-center sm:justify-between"
      role="status"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-text-secondary">مالک انتخاب‌شده</p>
        <p className="mt-1 truncate text-sm font-bold text-text-primary">
          {scopeTitle} · {ownerLabel}
        </p>
      </div>
      <div className="shrink-0 text-xs font-semibold text-text-secondary">
        {profileLoading ? (
          <span>در حال بررسی وضعیت پروفایل…</span>
        ) : profileStatus ? (
          <span className="rounded-full bg-surface px-3 py-1 text-text-primary">
            {profileViewLabelForScope(scope, profileStatus)}
          </span>
        ) : (
          <span className="text-text-secondary">پروفایلی برای این مالک یافت نشد</span>
        )}
      </div>
    </div>
  );
}