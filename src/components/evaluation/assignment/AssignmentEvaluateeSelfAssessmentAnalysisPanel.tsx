import { ChevronDown, LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import type { EvaluationSelfAssessment } from "../../../evaluation/api";
import { selfAssessmentStatusLabel } from "../../../evaluation/evaluationAiChatFormat";
import { canOpenSelfAssessmentAnalysis } from "../participation/participationSelfAssessmentNav";
import { SelfAssessmentAnalysisView } from "./SelfAssessmentAnalysisView";

type Props = {
  assessment: EvaluationSelfAssessment | undefined;
  onRetryAnalysis?: () => void;
  isRetryingAnalysis?: boolean;
};

function oneLineTeaser(text: string, max = 140): string {
  const normalized = text.trim().replace(/\s+/g, " ");
  if (normalized.length <= max) {
    return normalized;
  }
  return `${normalized.slice(0, max - 1)}…`;
}

export function AssignmentEvaluateeSelfAssessmentAnalysisPanel({
  assessment,
  onRetryAnalysis,
  isRetryingAnalysis = false,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  if (!assessment) {
    return null;
  }

  const status = assessment.displayStatus;
  const submitted =
    status === "SUBMITTED" || status === "ANALYZED";
  const analysisReady = canOpenSelfAssessmentAnalysis(status);
  const pending =
    Boolean(assessment.analysisPending) ||
    Boolean(assessment.analysisChatPending);
  const hasAnalysisBody = Boolean(assessment.analysis?.summary);

  if (!submitted && !pending && !assessment.analysisError) {
    return null;
  }

  const statusLabel = selfAssessmentStatusLabel(status);
  const teaser =
    analysisReady && assessment.analysis?.summary
      ? oneLineTeaser(assessment.analysis.summary)
      : pending
        ? "دستیار در حال تهیه تحلیل است؛ می‌توانید همزمان گفتگو را هم ببینید."
        : assessment.analysisError
          ? "تحلیل با خطا مواجه شد."
          : "پس از آماده شدن، جمع‌بندی اینجا نمایش داده می‌شود.";

  return (
    <article className="mt-4 rounded-xl border border-primary/25 bg-gradient-to-b from-primary/8 to-surface/80">
      <button
        type="button"
        className="flex w-full items-start gap-3 px-4 py-3 text-start"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span
          className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary"
          aria-hidden="true"
        >
          <Sparkles className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-text-primary">
              تحلیل خودارزیابی
            </span>
            <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-medium text-text-secondary">
              {statusLabel}
            </span>
            {pending ? (
              <LoaderCircle
                className="size-3.5 animate-spin text-primary"
                aria-hidden="true"
              />
            ) : null}
          </span>
          {!expanded ? (
            <span className="mt-1 block text-xs leading-5 text-text-secondary">
              {teaser}
            </span>
          ) : (
            <span className="mt-1 block text-[11px] text-text-secondary">
              جدا از گفتگو — برای مشاهدهٔ تعامل با دستیار «ورود به گفتگو» را
              بزنید.
            </span>
          )}
        </span>
        <ChevronDown
          className={`mt-1 size-4 shrink-0 text-text-secondary transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {expanded ? (
        <div className="border-t border-border/60 px-4 pb-4 pt-3">
          {pending && !hasAnalysisBody ? (
            <p
              className="flex items-center gap-2 text-xs leading-6 text-text-secondary"
              role="status"
            >
              <LoaderCircle
                className="size-4 shrink-0 animate-spin text-primary"
                aria-hidden="true"
              />
              تحلیل در حال آماده‌سازی است؛ این بخش به‌روز می‌شود.
            </p>
          ) : null}

          {assessment.analysisError ? (
            <div
              className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-6 text-danger"
              role="alert"
            >
              <p>{assessment.analysisError}</p>
              {onRetryAnalysis ? (
                <button
                  type="button"
                  className="mt-2 font-semibold text-danger underline disabled:opacity-50"
                  disabled={isRetryingAnalysis}
                  onClick={(event) => {
                    event.stopPropagation();
                    onRetryAnalysis();
                  }}
                >
                  {isRetryingAnalysis ? "در حال تلاش…" : "تلاش مجدد برای تحلیل"}
                </button>
              ) : null}
            </div>
          ) : null}

          {analysisReady && assessment.analysis ? (
            <div className="overflow-x-auto rounded-lg border border-border/50 bg-background/40 p-3">
              <SelfAssessmentAnalysisView
                analysis={assessment.analysis}
                compact
                formContext={{
                  schema: assessment.formSchema,
                  responses: assessment.responses,
                }}
              />
            </div>
          ) : null}

          {!analysisReady &&
          !pending &&
          !assessment.analysisError &&
          status === "SUBMITTED" ? (
            <p className="text-xs leading-6 text-text-secondary">
              خودارزیابی ثبت شده است؛ تحلیل به‌زودی در اینجا و در گفتگو ظاهر
              می‌شود.
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}