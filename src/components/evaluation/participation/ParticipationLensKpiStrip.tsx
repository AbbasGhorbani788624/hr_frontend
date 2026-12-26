import type { ParticipationLensSummary } from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export type ParticipationKpiTarget = "action" | "waiting" | "archives";

export function ParticipationLensKpiStrip({
  summary,
  activeTarget,
  onSelect,
}: {
  summary: ParticipationLensSummary;
  activeTarget?: ParticipationKpiTarget | null;
  onSelect: (target: ParticipationKpiTarget) => void;
}) {
  const items: {
    id: ParticipationKpiTarget;
    label: string;
    value: number;
  }[] = [
    {
      id: "action",
      label: "نیازمند اقدام",
      value: summary.actionRequired,
    },
    {
      id: "waiting",
      label: "منتظر دیگران",
      value: summary.waiting,
    },
    {
      id: "archives",
      label: "سوابق",
      value: summary.archives,
    },
  ];

  return (
    <div
      className="grid gap-2 sm:grid-cols-3"
      role="group"
      aria-label="شاخص‌های مشارکت"
    >
      {items.map((item) => {
        const pressed = activeTarget === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-pressed={pressed}
            className={`rounded-xl px-3 py-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
              pressed
                ? "bg-primary text-white"
                : "bg-surface/80 text-text-primary hover:bg-surface"
            }`}
          >
            <span
              className={`block text-xs font-medium ${pressed ? "text-white/90" : "text-text-secondary"}`}
            >
              {item.label}
            </span>
            <span className="mt-1 block text-2xl font-bold tabular-nums">
              {toFarsiNumber(String(item.value))}
            </span>
          </button>
        );
      })}
    </div>
  );
}