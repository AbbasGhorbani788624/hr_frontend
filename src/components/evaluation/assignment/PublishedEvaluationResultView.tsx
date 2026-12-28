import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import type { EvaluationPublishedSnapshot } from "../../../evaluation/api";
import {
  buildFinalEvaluationGenerativeResponse,
  type EvaluationAnalysisFormContext,
} from "../../../evaluation/evaluationGoalAnalysisGenerative";
import { EvaluationAnalysisGenerativeView } from "../EvaluationAnalysisGenerativeView";
export type NormalizedPublishedSnapshot = EvaluationPublishedSnapshot;

export function normalizePublishedSnapshotForView(
  snapshot: EvaluationPublishedSnapshot,
): NormalizedPublishedSnapshot {
  return {
    ...snapshot,
    title:
      typeof snapshot.title === "string" ? snapshot.title : "نتیجه ارزیابی دوره",
    executiveSummary:
      typeof snapshot.executiveSummary === "string"
        ? snapshot.executiveSummary
        : "",
    strengths: normalizeStringList(snapshot.strengths),
    developmentAreas: normalizeStringList(snapshot.developmentAreas),
    goalAlignmentNarrative:
      typeof snapshot.goalAlignmentNarrative === "string"
        ? snapshot.goalAlignmentNarrative
        : "",
    overallNarrative:
      typeof snapshot.overallNarrative === "string"
        ? snapshot.overallNarrative
        : "",
  };
}

function normalizeStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === "string"
          ? item.trim()
          : typeof item === "number"
            ? String(item)
            : "",
      )
      .filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    if (value.includes("\n")) {
      return value
        .split(/\n+/)
        .map((line) => line.replace(/^[-•*\d.)]+\s*/, "").trim())
        .filter(Boolean);
    }
    return [value.trim()];
  }
  return [];
}

export type ResultSummaryItem = {
  id: string;
  label: string;
  text: string;
};

export function buildResultSummaryItems(
  normalized: NormalizedPublishedSnapshot,
): ResultSummaryItem[] {
  const items: ResultSummaryItem[] = [];

  if (normalized.strengths[0]) {
    items.push({
      id: "strength",
      label: "نقطه قوت برجسته",
      text: normalized.strengths[0],
    });
  }
  if (normalized.developmentAreas[0]) {
    items.push({
      id: "development",
      label: "زمینه توسعه برجسته",
      text: normalized.developmentAreas[0],
    });
  }
  if (normalized.executiveSummary.trim()) {
    items.push({
      id: "executive",
      label: "جمع‌بندی",
      text: normalized.executiveSummary.trim(),
    });
  } else if (normalized.overallNarrative.trim()) {
    items.push({
      id: "overall",
      label: "جمع‌بندی عملکرد",
      text: normalized.overallNarrative.trim(),
    });
  }
  if (
    normalized.goalAlignmentNarrative.trim() &&
    items.length < 5
  ) {
    items.push({
      id: "alignment",
      label: "هم‌راستایی با اهداف",
      text: normalized.goalAlignmentNarrative.trim(),
    });
  }

  return items.slice(0, 5);
}

type SummaryProps = {
  normalized: NormalizedPublishedSnapshot;
  published: boolean;
};

export function EvaluationPublishedResultSummary({
  normalized,
  published,
}: SummaryProps) {
  const items = buildResultSummaryItems(normalized);
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      className="rounded-xl border border-primary/20 bg-primary/5 p-4"
      aria-label="خلاصه نتیجه"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-text-primary">خلاصه نتیجه</h3>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            published
              ? "bg-success/15 text-success"
              : "bg-warning/15 text-warning"
          }`}
        >
          {published ? "منتشرشده" : "پیش‌نویس تحلیل"}
        </span>
      </div>
      <ul className="mt-3 space-y-3">
        {items.map((item) => (
          <li key={item.id} className="text-sm leading-6">
            <span className="font-semibold text-text-primary">{item.label}</span>
            <p className="mt-0.5 text-text-secondary">{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CollapsibleReportSection({
  title,
  children,
  defaultOpen = true,
  tone = "neutral",
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  tone?: "neutral" | "success" | "warning";
}) {
  const [open, setOpen] = useState(defaultOpen);
  const toneClass =
    tone === "success"
      ? "border-success/20 bg-success/5"
      : tone === "warning"
        ? "border-warning/20 bg-warning/5"
        : "border-border bg-background/40";

  return (
    <div className={`rounded-xl border ${toneClass}`}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-start"
        aria-expanded={open}
      >
        <span className="text-sm font-bold text-text-primary">{title}</span>
        <ChevronDown
          className={`size-4 shrink-0 text-text-secondary transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      {open ? <div className="px-4 pb-4 pt-0">{children}</div> : null}
    </div>
  );
}

function PublishedEvaluationResultPlainDetail({
  normalized,
}: {
  normalized: NormalizedPublishedSnapshot;
}) {
  const strengths = normalized.strengths;
  const developmentAreas = normalized.developmentAreas;

  return (
    <div className="space-y-4">
      <header className="border-b border-border/60 pb-3">
        <h3 className="text-base font-bold text-text-primary">
          {normalized.title || "نتیجه ارزیابی دوره"}
        </h3>
        {normalized.executiveSummary ? (
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            {normalized.executiveSummary}
          </p>
        ) : null}
      </header>
      {strengths.length ? (
        <CollapsibleReportSection title="نقاط قوت" tone="success" defaultOpen>
          <ul className="list-disc space-y-1 pr-5 text-sm leading-6 text-text-secondary">
            {strengths.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </CollapsibleReportSection>
      ) : null}
      {developmentAreas.length ? (
        <CollapsibleReportSection
          title="زمینه‌های توسعه"
          tone="warning"
          defaultOpen
        >
          <ul className="list-disc space-y-1 pr-5 text-sm leading-6 text-text-secondary">
            {developmentAreas.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </CollapsibleReportSection>
      ) : null}
      {normalized.goalAlignmentNarrative ? (
        <CollapsibleReportSection
          title="هم‌راستایی با اهداف"
          defaultOpen={false}
        >
          <p className="text-sm leading-7 text-text-secondary">
            {normalized.goalAlignmentNarrative}
          </p>
        </CollapsibleReportSection>
      ) : null}
      {normalized.overallNarrative &&
      normalized.overallNarrative !== normalized.executiveSummary ? (
        <CollapsibleReportSection title="جمع‌بندی" defaultOpen={false}>
          <p className="text-sm leading-7 text-text-secondary">
            {normalized.overallNarrative}
          </p>
        </CollapsibleReportSection>
      ) : null}
    </div>
  );
}

export function PublishedEvaluationResultDetail({
  snapshot,
  formContext,
}: {
  snapshot: EvaluationPublishedSnapshot;
  formContext?: EvaluationAnalysisFormContext;
}) {
  const normalized = normalizePublishedSnapshotForView(snapshot);
  const generative = useMemo(
    () => buildFinalEvaluationGenerativeResponse(normalized, formContext),
    [normalized, formContext],
  );

  if (generative) {
    return (
      <EvaluationAnalysisGenerativeView
        response={generative}
        fallback={
          <PublishedEvaluationResultPlainDetail normalized={normalized} />
        }
      />
    );
  }

  return <PublishedEvaluationResultPlainDetail normalized={normalized} />;
}