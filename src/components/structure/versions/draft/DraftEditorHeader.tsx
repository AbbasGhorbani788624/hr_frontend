import { Settings2 } from "lucide-react";
import type { OrgStructureVersionMeta } from "../../../../lib/orgStructureVersionTypes";
import { orgStructureVersionStatusLabel, versionStatusClass } from "../../../../lib/orgStructureVersionLabels";
import { toFarsiNumber } from "../../../../utils/TofarsiNumber";
import { Button } from "../../../ui/Button";
import { CollapsibleHelpText } from "../ui/CollapsibleHelpText";

export function DraftEditorHeader({
  version,
  companyName,
  baseVersionLabel,
  onBack,
  onOpenWorkflow,
  onToggleSettings,
  settingsOpen,
  statsLine,
}: {
  version: OrgStructureVersionMeta;
  companyName: string;
  baseVersionLabel: string | null;
  onBack: () => void;
  onOpenWorkflow: () => void;
  onToggleSettings: () => void;
  settingsOpen: boolean;
  statsLine?: string;
}) {
  return (
    <header className="space-y-3 rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-semibold text-primary hover:underline"
          >
            بازگشت به فهرست نسخه‌ها
          </button>
          <h2 className="mt-1 text-lg font-bold text-text-primary">{version.title}</h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            شرکت {companyName} · نسخه {toFarsiNumber(String(version.versionNumber))}
            {baseVersionLabel ? ` · مبنا: ${baseVersionLabel}` : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-lg border border-border bg-input px-2.5 py-1 text-xs font-semibold ${versionStatusClass(version.status)}`}
          >
            {orgStructureVersionStatusLabel[version.status] ?? version.status}
          </span>
          <Button type="button" variant="secondary" className="h-9 text-xs" onClick={onToggleSettings}>
            <Settings2 className="size-3.5" aria-hidden />
            {settingsOpen ? "بستن تنظیمات" : "ویرایش اطلاعات نسخه"}
          </Button>
          <Button type="button" variant="secondary" className="h-9 text-xs" onClick={onOpenWorkflow}>
            تأیید و انتشار
          </Button>
        </div>
      </div>
      <CollapsibleHelpText
        summary="در حال طراحی نسخه پیشنهادی هستید. تغییرات این نسخه هنوز روی ساختار عملیاتی شرکت اعمال نمی‌شوند."
        defaultOpen={false}
      >
        تمام ویرایش‌های این صفحه فقط روی نسخه پیشنهادی ذخیره می‌شوند. پس از تأیید، ویرایش مستقیم ممکن
        نیست؛ پس از انتشار، نسخه
        رسمی و غیرقابل‌ویرایش ثبت می‌شود؛ اعمال روی ساختار عملیاتی شرکت مرحلهٔ جداگانهٔ
        عملیاتی‌سازی است.
      </CollapsibleHelpText>
      {statsLine ? (
        <p className="text-xs text-text-secondary" role="status">
          {statsLine}
        </p>
      ) : null}
    </header>
  );
}