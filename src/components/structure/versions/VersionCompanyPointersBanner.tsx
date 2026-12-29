import type { OrgStructureVersionMeta } from "../../../lib/orgStructureVersionTypes";
import { orgStructureVersionStatusLabel } from "../../../lib/orgStructureVersionLabels";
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

  const sameVersion = published && operational && published.id === operational.id;

  return (
    <div className="space-y-2">
      <p className="text-xs text-text-secondary">
        <strong className="font-semibold text-text-primary">نسخه رسمی</strong> آخرین Snapshot
        منتشرشده است؛ <strong className="font-semibold text-text-primary">نسخه عملیاتی</strong>{" "}
        ساختاری است که روی Live نشسته — ممکن است با رسمی جاری یکی نباشد تا عملیاتی‌سازی انجام
        شود.
      </p>
      <div className="grid gap-2 rounded-2xl border border-border bg-surface p-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl border border-border/70 bg-background/50 px-3 py-2">
          <p className="text-xs font-semibold text-text-secondary">نسخه رسمی جاری (انتشار)</p>
          {published ? (
            <>
              <p className="mt-1 font-bold text-text-primary">
                نسخه {toFarsiNumber(String(published.versionNumber))} — {published.title}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                {orgStructureVersionStatusLabel[published.status] ?? published.status}
              </p>
            </>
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
          <p className="text-xs font-semibold text-text-secondary">نسخه عملیاتی جاری (Live)</p>
          {operational ? (
            <>
              <p className="mt-1 font-bold text-text-primary">
                نسخه {toFarsiNumber(String(operational.versionNumber))} — {operational.title}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                {orgStructureVersionStatusLabel[operational.status] ?? operational.status}
                {operational.status === "SUPERSEDED"
                  ? " — هنوز روی ساختار عملیاتی است"
                  : null}
              </p>
            </>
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
      {sameVersion ? (
        <p className="text-xs text-success">نسخه رسمی و عملیاتی در حال حاضر یکسان هستند.</p>
      ) : published && operational ? (
        <p className="text-xs text-warning">
          نسخه رسمی و عملیاتی متفاوت‌اند — برای هم‌راستاسازی Live با رسمی جدید، نسخه منتشرشده را
          عملیاتی کنید.
        </p>
      ) : null}
    </div>
  );
}