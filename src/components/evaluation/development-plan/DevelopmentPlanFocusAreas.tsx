import type { NarrativeFocusAreaViewModel } from "./developmentPlanNarrativeViewModel";
import { DevelopmentPlanFocusAreaCard } from "./DevelopmentPlanFocusAreaCard";

export function DevelopmentPlanFocusAreas({
  focusAreas,
}: {
  focusAreas: NarrativeFocusAreaViewModel[];
}) {
  if (focusAreas.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="dev-plan-focus-areas">
      <h2 id="dev-plan-focus-areas" className="text-base font-bold text-text-primary">
        حوزه‌های توسعه
      </h2>
      <p className="mt-1 text-sm text-text-secondary">
        برای جزئیات هر حوزه، عنوان آن را باز کنید.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-1">
        {focusAreas.map((area, index) => (
          <DevelopmentPlanFocusAreaCard key={area.id} area={area} index={index} />
        ))}
      </div>
    </section>
  );
}