import { useMemo } from "react";
import type { DevelopmentPlan } from "../../../evaluation/developmentPlanApi";
import { formatPersianDate } from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import {
  actionStepNumber,
  barPositionPercent,
  computeTimelineWindow,
  type DateDraftMap,
  orderedDevelopmentActions,
  resolveActionDates,
  timelineStatusForDraft,
} from "./developmentPlanActionUtils";
import { DevelopmentPlanTimelineBadge } from "./DevelopmentPlanTimelineBadge";

const barTrackColor = {
  on_track: "bg-success/25 ring-success/35",
  at_risk: "bg-warning/25 ring-warning/40",
  delayed: "bg-danger/25 ring-danger/35",
  completed: "bg-primary/25 ring-primary/35",
} as const;

const barFillColor = {
  on_track: "bg-success",
  at_risk: "bg-warning",
  delayed: "bg-danger",
  completed: "bg-primary",
} as const;

export function DevelopmentPlanActionsTimelineView({
  plan,
  dateDraft,
  isDraftPhase,
  onSelectAction,
}: {
  plan: DevelopmentPlan;
  dateDraft: DateDraftMap;
  isDraftPhase: boolean;
  onSelectAction: (actionId: string) => void;
}) {
  const actions = orderedDevelopmentActions(plan.actions);
  const window = useMemo(
    () => computeTimelineWindow(actions, dateDraft),
    [actions, dateDraft],
  );

  const ticks = useMemo(
    () => (window ? buildAxisTicks(window) : []),
    [window],
  );

  if (!window) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        بازه زمانی برای نمایش خط زمان موجود نیست.
      </p>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
        <span>
          افق: {formatPersianDate(window.min)} – {formatPersianDate(window.max)}
        </span>
        <span className="text-[11px]">
          {!isDraftPhase ? "نوار پررنگ = پیشرفت ثبت‌شده روی بازه برنامه" : null}
        </span>
      </div>

      <div className="flex rounded-lg border border-border/80">
        <div className="w-[min(38%,14rem)] shrink-0 border-e border-border/80 bg-background/50">
          <div className="flex h-11 items-center border-b border-border/60 px-2 text-xs font-semibold text-text-secondary">
            اقدام
          </div>
          {actions.map((action) => {
            const step = actionStepNumber(action, plan.actions);
            return (
              <div
                key={action.id}
                className="flex h-[4.25rem] items-center border-b border-border/40 px-2 last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => onSelectAction(action.id)}
                  className="line-clamp-2 text-start text-xs font-semibold text-text-primary hover:text-primary"
                >
                  <span className="me-1 text-primary">
                    {toFarsiNumber(String(step))}.
                  </span>
                  {action.title}
                </button>
              </div>
            );
          })}
        </div>

        <div className="min-w-0 flex-1 overflow-x-auto" dir="ltr">
          <div className="min-w-[36rem] px-4 pb-1 pt-1">
            <div className="relative border-b border-border/60 bg-background/30 pb-2 pt-1">
              <div className="relative h-9">
                {ticks.map((tick, index) => (
                  <span
                    key={`${tick.pct}-${tick.label}`}
                    className={`absolute top-0 max-w-[5.5rem] truncate text-[10px] font-medium leading-tight text-text-primary ${tickPositionClass(
                      index,
                      ticks.length,
                    )}`}
                    style={{ left: `${tick.pct}%` }}
                  >
                    {tick.label}
                  </span>
                ))}
              </div>
            </div>
            {actions.map((action) => {
              const timeline = timelineStatusForDraft(action, dateDraft);
              const pos = barPositionPercent(action, dateDraft, window);
              const dates = resolveActionDates(action, dateDraft);
              const progress = Math.min(100, Math.max(0, action.progressPercent));
              const showEndpointDates = pos.width >= 8;

              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => onSelectAction(action.id)}
                  className="relative flex h-[4.25rem] w-full border-b border-border/40 last:border-b-0 hover:bg-primary/5"
                >
                  <div
                    className="absolute top-1/2 -translate-y-1/2"
                    style={{
                      left: `${pos.left}%`,
                      width: `${pos.width}%`,
                      minWidth: "0.5rem",
                    }}
                  >
                    {showEndpointDates ? (
                      <>
                        <span
                          className="pointer-events-none absolute -top-5 z-10 max-w-[6rem] -translate-x-1/2 truncate rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-text-primary shadow-sm ring-1 ring-border"
                          style={{ left: 0 }}
                          dir="rtl"
                        >
                          {formatPersianDate(dates.startDate)}
                        </span>
                        <span
                          className="pointer-events-none absolute -top-5 z-10 max-w-[6rem] -translate-x-1/2 truncate rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-text-primary shadow-sm ring-1 ring-border"
                          style={{ left: "100%" }}
                          dir="rtl"
                        >
                          {formatPersianDate(dates.endDate)}
                        </span>
                      </>
                    ) : null}

                    <div className="relative h-5 overflow-hidden rounded-md ring-1 ring-inset ring-border/40">
                      <span
                        className={`absolute inset-0 ${barTrackColor[timeline]}`}
                        aria-hidden
                      />
                      {isDraftPhase ? (
                        <span
                          className={`absolute inset-y-0 start-0 ${barFillColor[timeline]}`}
                          style={{ width: "100%" }}
                        />
                      ) : (
                        <span
                          className={`absolute inset-y-0 start-0 ${barFillColor[timeline]}`}
                          style={{ width: `${progress}%` }}
                        />
                      )}
                    </div>

                    {!isDraftPhase && progress > 0 ? (
                      <span
                        className="pointer-events-none absolute -bottom-5 start-0 text-[10px] font-bold text-text-primary"
                        dir="rtl"
                      >
                        {toFarsiNumber(String(progress))}٪
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
        <DevelopmentPlanTimelineBadge status="on_track" />
        <DevelopmentPlanTimelineBadge status="at_risk" />
        <DevelopmentPlanTimelineBadge status="delayed" />
        {!isDraftPhase ? (
          <span>پس‌زمینه روشن = کل بازه برنامه؛ نوار پر = پیشرفت ثبت‌شده</span>
        ) : null}
      </div>
    </div>
  );
}

function buildAxisTicks(
  window: NonNullable<ReturnType<typeof computeTimelineWindow>>,
) {
  const ticks: { pct: number; label: string }[] = [];
  const segments = Math.min(6, Math.max(3, Math.floor(window.spanMs / (30 * 86400000))));
  for (let i = 0; i <= segments; i += 1) {
    const pct = (i / segments) * 100;
    const ms = window.startMs + (window.spanMs * i) / segments;
    const day = Math.floor(ms / 86400000);
    const iso = new Date(day * 86400000 + 12 * 3600000).toISOString().slice(0, 10);
    ticks.push({ pct, label: formatPersianDate(iso) });
  }
  return ticks;
}

function tickPositionClass(index: number, total: number) {
  if (index === 0) {
    return "translate-x-0 text-start";
  }
  if (index === total - 1) {
    return "-translate-x-full text-end";
  }
  return "-translate-x-1/2 text-center";
}