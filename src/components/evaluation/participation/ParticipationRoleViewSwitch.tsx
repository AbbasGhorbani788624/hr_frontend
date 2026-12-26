import type { ParticipationCartableView } from "./participationViewPersistence";

const viewLabels: Record<ParticipationCartableView, string> = {
  evaluatee: "ارزیابی‌شونده",
  evaluator: "ارزیاب",
  admin: "تأییدهای مدیر",
};

export function ParticipationRoleViewSwitch({
  value,
  onChange,
  showAdmin,
}: {
  value: ParticipationCartableView;
  onChange: (view: ParticipationCartableView) => void;
  showAdmin: boolean;
}) {
  const options: ParticipationCartableView[] = showAdmin
    ? ["evaluatee", "evaluator", "admin"]
    : ["evaluatee", "evaluator"];

  return (
    <div
      className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-background/60 p-1"
      role="tablist"
      aria-label="دید نقش در کارتابل"
    >
      {options.map((option) => {
        const selected = value === option;
        return (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              selected
                ? "bg-primary text-white"
                : "text-text-secondary hover:bg-surface hover:text-text-primary"
            }`}
          >
            {viewLabels[option]}
          </button>
        );
      })}
    </div>
  );
}