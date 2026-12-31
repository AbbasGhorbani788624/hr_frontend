import { ChevronLeft, ChevronRight, ListTree, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { EvaluationGoal } from "../../evaluation/api";
import { listLockedGoalsForChat } from "../../evaluation/evaluationGoalContextChat";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type Props = {
  goals: EvaluationGoal[];
  selectedGoalId: string;
  onSelectGoalId: (goalId: string) => void;
  className?: string;
  mobileOpen?: boolean;
  onMobileOpenChange?: (open: boolean) => void;
};

export function EvaluationGoalCriterionSidePanel({
  goals,
  selectedGoalId,
  onSelectGoalId,
  className = "",
  mobileOpen = false,
  onMobileOpenChange,
}: Props) {
  const lockedGoals = useMemo(() => listLockedGoalsForChat(goals), [goals]);
  const [collapsed, setCollapsed] = useState(false);
  const activeGoal =
    lockedGoals.find((g) => g.id === selectedGoalId) ?? lockedGoals[0] ?? null;

  if (!lockedGoals.length) {
    return null;
  }

  const goalList = (
    <ul className="space-y-1" role="listbox" aria-label="فهرست اهداف">
      {lockedGoals.map((goal, index) => {
        const active = goal.id === (activeGoal?.id ?? "");
        return (
          <li key={goal.id}>
            <button
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => {
                onSelectGoalId(goal.id);
                onMobileOpenChange?.(false);
              }}
              className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-right transition ${
                active
                  ? "bg-primary/15 text-primary"
                  : "text-text-secondary hover:bg-background/60 hover:text-text-primary"
              }`}
            >
              <span
                className={`mt-0.5 shrink-0 text-[10px] font-bold tabular-nums ${
                  active ? "text-primary" : "text-text-secondary"
                }`}
              >
                {toFarsiNumber(String(index + 1))}
              </span>
              <span
                className={`line-clamp-2 min-w-0 flex-1 text-xs leading-5 ${
                  active ? "font-semibold" : "font-medium"
                }`}
              >
                {goal.title}
              </span>
              {active ? (
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <aside
        className={`hidden h-full min-h-0 shrink-0 flex-col border-e border-border/60 bg-surface/50 lg:flex ${
          collapsed ? "w-11" : "w-60"
        } ${className}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-1 border-b border-border/50 px-2 py-2">
          {!collapsed ? (
            <>
              <span className="flex items-center gap-1.5 truncate text-xs font-bold text-text-primary">
                <ListTree className="size-3.5 shrink-0 text-primary" aria-hidden />
                اهداف
              </span>
              <button
                type="button"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover"
                onClick={() => setCollapsed(true)}
                aria-label="جمع کردن فهرست اهداف"
              >
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="mx-auto inline-flex size-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-hover"
              onClick={() => setCollapsed(false)}
              aria-label="باز کردن فهرست اهداف"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
          )}
        </div>
        {!collapsed ? (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
            {goalList}
          </div>
        ) : null}
      </aside>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-[10000] flex flex-col bg-background/98 lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-bold text-text-primary">انتخاب هدف</p>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-xl border border-border"
              onClick={() => onMobileOpenChange?.(false)}
              aria-label="بستن"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">{goalList}</div>
        </div>
      ) : null}
    </>
  );
}