import { useMemo } from "react";
import { scopeLabel } from "../performance-competency/labels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { ProfileResolutionGoal } from "./profileInsightsTypes";
import { filterGoalsForJobAssignment } from "./profileInsightsTypes";

function formatTarget(goal: ProfileResolutionGoal): string | null {
  const parts: string[] = [];
  if (goal.data.targetValue) {
    parts.push(toFarsiNumber(goal.data.targetValue));
  }
  if (goal.data.unit) {
    parts.push(goal.data.unit);
  }
  if (goal.data.measurementMethod) {
    parts.push(`(${goal.data.measurementMethod})`);
  }
  return parts.length > 0 ? parts.join(" ") : null;
}

export function ProfilePerspectiveGoalsPanel({
  goals,
  jobId = "",
  prefiltered = false,
  heading = "اهداف و انتظارات عملکردی (فقط خواندنی)",
  description = "این اهداف توسط سازمان تعریف شده‌اند. در بخش زیر نتایج واقعی و شواهد خود را ثبت کنید.",
}: {
  goals: ProfileResolutionGoal[];
  jobId?: string;
  /** When true, `goals` are already scoped (e.g. position assignment). */
  prefiltered?: boolean;
  heading?: string;
  description?: string;
}) {
  const filtered = useMemo(
    () =>
      prefiltered
        ? goals
        : filterGoalsForJobAssignment(goals, jobId),
    [goals, jobId, prefiltered],
  );

  if (filtered.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-border bg-background/60 p-4 sm:p-5">
        <h3 className="text-sm font-semibold text-text-primary">{heading}</h3>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          برای این شغل هدف عملکردی فعالی در برآیند سازمان (سطح شغل یا شرکت)
          یافت نشد. همچنان می‌توانید عملکردهای خود را به‌صورت آزاد ثبت کنید.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-background/60 p-4 sm:p-5">
      <div>
        <h3 className="text-sm font-semibold text-text-primary">{heading}</h3>
        <p className="mt-1 text-xs leading-5 text-text-secondary">{description}</p>
      </div>
      <ul className="space-y-3">
        {filtered.map((goal) => {
          const target = formatTarget(goal);
          return (
            <li
              key={goal.data.id}
              className="rounded-xl border border-border bg-surface px-4 py-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-text-primary">
                  {goal.data.title}
                </span>
                <span className="rounded-lg bg-primary-light/50 px-2 py-0.5 text-xs font-medium text-primary">
                  {scopeLabel(goal.scope)}
                </span>
              </div>
              {goal.data.description ? (
                <p className="mt-2 text-xs leading-5 text-text-secondary">
                  {goal.data.description}
                </p>
              ) : null}
              {target ? (
                <p className="mt-2 text-xs text-text-primary">
                  <span className="text-text-secondary">هدف / معیار: </span>
                  {target}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}