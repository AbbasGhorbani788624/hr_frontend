import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { NarrativeFocusAreaViewModel } from "./developmentPlanNarrativeViewModel";
import { DevelopmentPlanCollapsible } from "./DevelopmentPlanCollapsible";
import { truncatePersian } from "./developmentPlanNarrativeViewModel";

function BulletList({ items }: { items: string[] }) {
  if (items.length === 0) {
    return null;
  }
  return (
    <ul className="list-disc space-y-1.5 pr-5 text-sm leading-7">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

export function DevelopmentPlanFocusAreaCard({
  area,
  index,
}: {
  area: NarrativeFocusAreaViewModel;
  index: number;
}) {
  const [open, setOpen] = useState(index === 0);
  const panelId = useId();
  const preview = truncatePersian(area.rationale, 140);

  const hasDetails =
    Boolean(area.rationale) ||
    area.steps.length > 0 ||
    area.deliverables.length > 0 ||
    area.combinedActivities.length > 0 ||
    area.evidenceToKeep.length > 0 ||
    Boolean(area.timing) ||
    area.successMeasures.length > 0;

  return (
    <article className="rounded-xl border border-border/70 bg-surface/50 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-3 px-4 py-3 text-start hover:bg-surface/80"
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/15 text-xs font-bold text-primary">
          {(index + 1).toLocaleString("fa-IR")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-text-primary">{area.title}</span>
          {preview ? (
            <span className="mt-1 block text-sm leading-6 text-text-secondary">
              {open ? null : preview}
            </span>
          ) : null}
          {area.timing && !open ? (
            <span className="mt-1 block text-xs text-primary/90">{area.timing}</span>
          ) : null}
        </span>
        <ChevronDown
          className={`mt-1 size-4 shrink-0 text-text-secondary transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      {open && hasDetails ? (
        <div id={panelId} className="space-y-3 border-t border-border/50 px-4 pb-4 pt-3">
          {area.timing ? (
            <p className="text-sm text-text-secondary">
              <span className="font-semibold text-text-primary">زمان‌بندی: </span>
              {area.timing}
            </p>
          ) : null}
          {area.rationale ? (
            <DevelopmentPlanCollapsible title="چرا این حوزه اهمیت دارد؟" defaultOpen>
              <p className="leading-8">{area.rationale}</p>
            </DevelopmentPlanCollapsible>
          ) : null}
          {area.steps.length > 0 ? (
            <DevelopmentPlanCollapsible title="گام‌های پیشنهادی" defaultOpen={false}>
              <BulletList items={area.steps} />
            </DevelopmentPlanCollapsible>
          ) : null}
          {area.deliverables.length > 0 ? (
            <DevelopmentPlanCollapsible title="خروجی‌های مورد انتظار" defaultOpen={false}>
              <BulletList items={area.deliverables} />
            </DevelopmentPlanCollapsible>
          ) : null}
          {area.combinedActivities.length > 0 ? (
            <DevelopmentPlanCollapsible
              title="فعالیت‌ها و خروجی‌های پیشنهادی"
              defaultOpen={false}
            >
              <BulletList items={area.combinedActivities} />
            </DevelopmentPlanCollapsible>
          ) : null}
          {area.evidenceToKeep.length > 0 ? (
            <DevelopmentPlanCollapsible title="شواهد قابل نگهداری" defaultOpen={false}>
              <BulletList items={area.evidenceToKeep} />
            </DevelopmentPlanCollapsible>
          ) : null}
          {area.successMeasures.length > 0 ? (
            <DevelopmentPlanCollapsible title="معیارهای موفقیت" defaultOpen={false}>
              <BulletList items={area.successMeasures} />
            </DevelopmentPlanCollapsible>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}