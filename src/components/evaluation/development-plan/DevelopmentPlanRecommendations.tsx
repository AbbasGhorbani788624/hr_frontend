import { DevelopmentPlanCollapsible } from "./DevelopmentPlanCollapsible";

export function DevelopmentPlanRecommendations({
  items,
}: {
  items: string[];
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="dev-plan-supplemental-rec">
      <DevelopmentPlanCollapsible
        title={`توصیه‌های تکمیلی (${items.length.toLocaleString("fa-IR")} مورد)`}
        defaultOpen={items.length <= 5}
      >
        <ul className="list-disc space-y-2 pr-5 text-sm leading-7 text-text-secondary">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </DevelopmentPlanCollapsible>
    </section>
  );
}