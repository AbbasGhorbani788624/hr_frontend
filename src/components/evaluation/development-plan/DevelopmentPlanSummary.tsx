import { useState } from "react";
import type { DevelopmentPlanNarrativeViewModel } from "./developmentPlanNarrativeViewModel";

const SUMMARY_COLLAPSE_CHARS = 480;

export function DevelopmentPlanSummary({
  model,
  narrativeTitle,
}: {
  model: Pick<
    DevelopmentPlanNarrativeViewModel,
    "summary" | "primaryPriority" | "focusAreas"
  >;
  narrativeTitle: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const summary = model.summary.trim();
  const needsCollapse = summary.length > SUMMARY_COLLAPSE_CHARS;
  const visibleSummary =
    needsCollapse && !expanded
      ? `${summary.slice(0, SUMMARY_COLLAPSE_CHARS).trim()}…`
      : summary;

  return (
    <section
      aria-labelledby="dev-plan-executive-summary"
      className="rounded-xl border border-primary/15 bg-primary/[0.06] p-4 sm:p-5"
    >
      <h2
        id="dev-plan-executive-summary"
        className="text-base font-bold text-text-primary"
      >
        خلاصه تحلیل
      </h2>
      <p className="mt-1 text-sm text-text-secondary">
        عنوان پیشنهادی تحلیل:{" "}
        <span className="font-semibold text-text-primary">{narrativeTitle}</span>
      </p>
      {summary ? (
        <div className="mt-3">
          <p className="text-sm leading-8 text-text-secondary sm:text-[15px]">
            {visibleSummary}
          </p>
          {needsCollapse ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 text-sm font-semibold text-primary hover:underline"
            >
              {expanded ? "نمایش کمتر" : "مشاهده بیشتر"}
            </button>
          ) : null}
        </div>
      ) : null}
      {model.primaryPriority ? (
        <div className="mt-4 rounded-lg bg-background/40 px-3 py-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
            اولویت اصلی توسعه
          </p>
          <p className="mt-1 text-sm font-semibold leading-7 text-text-primary">
            {model.primaryPriority}
          </p>
        </div>
      ) : null}
      {model.focusAreas.length > 0 ? (
        <p className="mt-3 text-sm text-text-secondary">
          <span className="font-semibold text-text-primary">
            {model.focusAreas.length.toLocaleString("fa-IR")}
          </span>{" "}
          حوزه توسعه شناسایی شده است.
        </p>
      ) : null}
    </section>
  );
}