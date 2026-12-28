import { useMemo } from "react";
import type { EvaluationSelfAssessmentAnalysis } from "../../../evaluation/api";
import {
  buildSelfAssessmentAnalysisGenerativeResponse,
  type EvaluationAnalysisFormContext,
} from "../../../evaluation/evaluationGoalAnalysisGenerative";
import { EvaluationAnalysisGenerativeView } from "../EvaluationAnalysisGenerativeView";

function SelfAssessmentAnalysisPlainFallback({
  analysis,
  compact,
}: {
  analysis: EvaluationSelfAssessmentAnalysis;
  compact?: boolean;
}) {
  const textClass = compact
    ? "space-y-2.5 text-xs leading-6 text-text-secondary"
    : "space-y-3 text-sm leading-7 text-text-secondary";

  return (
    <div className={textClass}>
      {analysis.summary ? (
        <p>
          <span className="font-semibold text-text-primary">جمع‌بندی: </span>
          {analysis.summary}
        </p>
      ) : null}
      {analysis.strengths?.length ? (
        <div>
          <p className="font-semibold text-success">نقاط قوت</p>
          <ul className="mt-1 list-disc space-y-0.5 pr-5">
            {analysis.strengths.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {analysis.growthAreas?.length ? (
        <div>
          <p className="font-semibold text-warning">زمینه‌های رشد</p>
          <ul className="mt-1 list-disc space-y-0.5 pr-5">
            {analysis.growthAreas.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {analysis.goalAlignmentNotes ? (
        <p>
          <span className="font-semibold text-text-primary">هم‌راستایی: </span>
          {analysis.goalAlignmentNotes}
        </p>
      ) : null}
    </div>
  );
}

export function SelfAssessmentAnalysisView({
  analysis,
  compact = false,
  formContext,
}: {
  analysis: EvaluationSelfAssessmentAnalysis;
  compact?: boolean;
  formContext?: EvaluationAnalysisFormContext;
}) {
  const generative = useMemo(
    () => buildSelfAssessmentAnalysisGenerativeResponse(analysis, formContext),
    [analysis, formContext],
  );

  return (
    <EvaluationAnalysisGenerativeView
      response={generative}
      className={compact ? "text-sm" : undefined}
      fallback={
        <SelfAssessmentAnalysisPlainFallback
          analysis={analysis}
          compact={compact}
        />
      }
    />
  );
}