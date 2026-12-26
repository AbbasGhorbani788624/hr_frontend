import type { EvaluationGoal } from "../../evaluation/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type Props = {
  goal: EvaluationGoal;
  ratedScore: number | null;
  disabled?: boolean;
  onSelectLevel: (levelScore: number) => void;
};

export function CriteriaChatSelfAssessmentLevels({
  goal,
  ratedScore,
  disabled = false,
  onSelectLevel,
}: Props) {
  const levels = goal.ratingScale?.levels ?? [];
  if (!levels.length) {
    return (
      <p className="shrink-0 border-b border-border/50 px-3 py-2 text-xs text-text-secondary">
        برای این هدف مقیاس سطح تعریف نشده است.
      </p>
    );
  }

  return (
    <div className="shrink-0 border-b border-border/50 bg-background/20 px-3 py-3 sm:px-4">
      <p className="text-xs font-bold text-text-primary">
        سطح خودارزیابی — انتخاب و ارسال برای دستیار
      </p>
      <p className="mt-1 text-xs leading-6 text-text-secondary">
        یکی از سطوح زیر را بزنید؛ امتیاز ثبت می‌شود و همان معیار برای دستیار
        فرستاده می‌شود. پاسخ در گفتگوی بالا نمایش داده می‌شود.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {levels.map((level) => {
          const active = ratedScore === level.score;
          return (
            <li key={level.score}>
              <button
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => onSelectLevel(level.score)}
                className={`flex h-full w-full flex-col rounded-xl border p-3 text-right transition sm:min-h-[5.75rem] ${
                  active
                    ? "border-primary bg-primary/15 ring-2 ring-primary/30"
                    : "border-border bg-surface/80 hover:border-primary/35"
                }`}
              >
                <span
                  className={`text-sm font-bold ${active ? "text-primary" : "text-text-primary"}`}
                >
                  {toFarsiNumber(String(level.score))}. {level.label}
                </span>
                <span className="mt-1.5 line-clamp-4 text-xs leading-6 text-text-secondary">
                  {level.description}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}