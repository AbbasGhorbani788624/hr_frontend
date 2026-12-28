import { useMemo, useState } from "react";
import type { DevelopmentPlan, DevelopmentPlanAction } from "../../../evaluation/developmentPlanApi";
import {
  actionStatusLabel,
  actionTimelineLabel,
  actionTimelineStatus,
} from "../../../evaluation/developmentPlanDisplay";
import { formatPersianDate } from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

function ganttWindow(actions: DevelopmentPlanAction[]) {
  if (actions.length === 0) {
    return null;
  }
  const starts = actions.map((a) => a.startDate);
  const ends = actions.map((a) => a.endDate);
  const min = starts.reduce((a, b) => (a < b ? a : b));
  const max = ends.reduce((a, b) => (a > b ? a : b));
  const startMs = new Date(`${min}T12:00:00.000Z`).getTime();
  const endMs = new Date(`${max}T12:00:00.000Z`).getTime();
  const span = Math.max(endMs - startMs, 24 * 60 * 60 * 1000);
  return { min, max, startMs, span };
}

function barStyle(action: DevelopmentPlanAction, window: NonNullable<ReturnType<typeof ganttWindow>>) {
  const left =
    ((new Date(`${action.startDate}T12:00:00.000Z`).getTime() - window.startMs) /
      window.span) *
    100;
  const width =
    ((new Date(`${action.endDate}T12:00:00.000Z`).getTime() -
      new Date(`${action.startDate}T12:00:00.000Z`).getTime()) /
      window.span) *
    100;
  return {
    left: `${Math.max(0, Math.min(100, left))}%`,
    width: `${Math.max(4, Math.min(100 - left, width))}%`,
  };
}

const timelineBadgeClass = {
  on_track: "bg-success/15 text-success",
  at_risk: "bg-warning/15 text-warning",
  delayed: "bg-danger/15 text-danger",
  completed: "bg-primary/15 text-primary",
} as const;

export function DevelopmentPlanGanttTable({
  plan,
  readOnly,
  dateDraft,
  onDateDraftChange,
  onProgressChange,
}: {
  plan: DevelopmentPlan;
  readOnly: boolean;
  dateDraft?: Record<string, { startDate: string; endDate: string }>;
  onDateDraftChange?: (
    actionId: string,
    patch: Partial<{ startDate: string; endDate: string }>,
  ) => void;
  onProgressChange?: (actionId: string, progressPercent: number) => void;
}) {
  const window = useMemo(() => ganttWindow(plan.actions), [plan.actions]);
  const [localProgress, setLocalProgress] = useState<Record<string, string>>({});

  const prerequisiteTitle = (action: DevelopmentPlanAction) => {
    if (!action.prerequisiteActionId) {
      return "—";
    }
    const prereq = plan.actions.find((row) => row.id === action.prerequisiteActionId);
    return prereq?.title ?? "—";
  };

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="min-w-[960px] w-full text-start text-xs">
          <thead className="border-b border-border bg-background/90 text-[11px] font-semibold text-text-secondary">
            <tr>
              <th className="px-2 py-2">عنوان اقدام</th>
              <th className="px-2 py-2">پیش‌نیاز</th>
              <th className="w-16 px-2 py-2">پیشرفت (%)</th>
              <th className="px-2 py-2">تکمیل</th>
              <th className="px-2 py-2">وضعیت</th>
              <th className="px-2 py-2">زمان‌بندی</th>
              <th className="min-w-[220px] px-2 py-2">گانت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {plan.actions.map((action) => {
              const timeline = actionTimelineStatus(action);
              const dates = dateDraft?.[action.id] ?? {
                startDate: action.startDate,
                endDate: action.endDate,
              };
              const progressValue =
                localProgress[action.id] ?? String(action.progressPercent);
              return (
                <tr key={action.id} className="bg-surface/50 align-top">
                  <td className="max-w-[200px] px-2 py-2">
                    <p className="font-semibold text-text-primary">{action.title}</p>
                    <p className="mt-1 text-[10px] leading-5 text-text-secondary">
                      {action.description}
                    </p>
                    {plan.status === "ACTIONS_DRAFT" && !readOnly ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <label className="text-[10px] text-text-secondary">
                          شروع
                          <input
                            type="date"
                            value={dates.startDate}
                            onChange={(event) =>
                              onDateDraftChange?.(action.id, {
                                startDate: event.currentTarget.value,
                              })
                            }
                            className="mt-0.5 block rounded border border-border bg-background px-1 py-0.5 text-[11px]"
                          />
                        </label>
                        <label className="text-[10px] text-text-secondary">
                          پایان
                          <input
                            type="date"
                            value={dates.endDate}
                            onChange={(event) =>
                              onDateDraftChange?.(action.id, {
                                endDate: event.currentTarget.value,
                              })
                            }
                            className="mt-0.5 block rounded border border-border bg-background px-1 py-0.5 text-[11px]"
                          />
                        </label>
                      </div>
                    ) : (
                      <p className="mt-1 text-[10px] text-text-secondary">
                        {formatPersianDate(action.startDate)} –{" "}
                        {formatPersianDate(action.endDate)}
                      </p>
                    )}
                  </td>
                  <td className="px-2 py-2 text-text-secondary">{prerequisiteTitle(action)}</td>
                  <td className="px-2 py-2">
                    {plan.status === "LOCKED" && !readOnly ? (
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={progressValue}
                        onChange={(event) =>
                          setLocalProgress((prev) => ({
                            ...prev,
                            [action.id]: event.currentTarget.value,
                          }))
                        }
                        onBlur={() => {
                          const parsed = Number(progressValue);
                          if (!Number.isNaN(parsed)) {
                            onProgressChange?.(
                              action.id,
                              Math.max(0, Math.min(100, Math.round(parsed))),
                            );
                          }
                        }}
                        className="w-14 rounded border border-border bg-background px-1 py-1 text-center text-[11px]"
                      />
                    ) : (
                      <span>{toFarsiNumber(String(action.progressPercent))}</span>
                    )}
                  </td>
                  <td className="px-2 py-2">
                    <input
                      type="checkbox"
                      checked={action.progressPercent >= 100}
                      readOnly
                      aria-label="تکمیل"
                    />
                  </td>
                  <td className="px-2 py-2 text-text-secondary">
                    {actionStatusLabel(action)}
                  </td>
                  <td className="px-2 py-2">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${timelineBadgeClass[timeline]}`}
                    >
                      {actionTimelineLabel[timeline]}
                    </span>
                  </td>
                  <td className="px-2 py-3">
                    {window ? (
                      <div className="relative h-6 rounded bg-background/80">
                        <div
                          className={`absolute top-1 h-4 rounded ${
                            timeline === "delayed"
                              ? "bg-danger/80"
                              : timeline === "at_risk"
                                ? "bg-warning/80"
                                : timeline === "completed"
                                  ? "bg-success"
                                  : "bg-success/70"
                          }`}
                          style={barStyle(action, window)}
                        >
                          <div
                            className="absolute inset-y-0 left-0 rounded bg-white/25"
                            style={{
                              width: `${Math.min(100, action.progressPercent)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-3 text-[10px] text-text-secondary">
        <span>
          <span className="me-1 inline-block size-2 rounded bg-success" />
          طبق برنامه
        </span>
        <span>
          <span className="me-1 inline-block size-2 rounded bg-warning" />
          در معرض تأخیر
        </span>
        <span>
          <span className="me-1 inline-block size-2 rounded bg-danger" />
          تأخیر
        </span>
      </div>
    </div>
  );
}