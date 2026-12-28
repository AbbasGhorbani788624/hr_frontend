import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import { formatPersianDate } from "../../../utils/persianDate";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export function VersionCompanyPointersBanner({
  versions,
  publishedVersionId,
  operationalVersionId,
}: {
  versions: OrgStructureVersionMeta[];
  publishedVersionId: string | null;
  operationalVersionId: string | null;
}) {
  const published = versions.find((v) => v.id === publishedVersionId) ?? null;
  const operational = versions.find((v) => v.id === operationalVersionId) ?? null;

  if (!published && !operational) {
    return null;
  }

  return (
    <div className="grid gap-2 rounded-2xl border border-border bg-surface p-3 text-sm sm:grid-cols-2">
      <div className="rounded-xl border border-border/70 bg-background/50 px-3 py-2">
        <p className="text-xs font-semibold text-text-secondary">نسخه رسمی جاری</p>
        {published ? (
          <p className="mt-1 font-bold text-text-primary">
            نسخه {toFarsiNumber(String(published.versionNumber))} — {published.title}
          </p>
        ) : (
          <p className="mt-1 text-text-secondary">تعریف نشده</p>
        )}
        {published?.validFrom ? (
          <p className="mt-1 text-xs text-text-secondary">
            تاریخ مصوبه: {formatPersianDate(published.validFrom)}
          </p>
        ) : null}
      </div>
      <div className="rounded-xl border border-success/30 bg-success/5 px-3 py-2">
        <p className="text-xs font-semibold text-text-secondary">نسخه عملیاتی جاری</p>
        {operational ? (
          <p className="mt-1 font-bold text-text-primary">
            نسخه {toFarsiNumber(String(operational.versionNumber))} — {operational.title}
          </p>
        ) : (
          <p className="mt-1 text-text-secondary">هنوز عملیاتی نشده</p>
        )}
        {operational?.operationalAppliedAt ? (
          <p className="mt-1 text-xs text-text-secondary">
            تاریخ اجرای واقعی: {formatPersianDate(operational.operationalAppliedAt)}
          </p>
        ) : null}
      </div>
    </div>
  );
}