import type { EvaluationFormQuestion } from "../../evaluation/api";
import { coerceChoiceOptions } from "../evaluation/EvaluationSelfAssessmentQuestions";
import { evaluationQuestionTypes } from "../evaluation/evaluationTemplateFormShared";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

function questionTypeLabel(type: EvaluationFormQuestion["questionType"]) {
  return (
    evaluationQuestionTypes.find((item) => item.value === type)?.label ?? type
  );
}

type Props = {
  title?: string | null;
  description?: string | null;
  questions: EvaluationFormQuestion[];
  className?: string;
};

export function EvaluationFormStructurePreview({
  title,
  description,
  questions,
  className = "",
}: Props) {
  if (!questions.length) {
    return null;
  }

  return (
    <article
      className={`rounded-2xl border border-border bg-surface/90 p-4 ${className}`}
    >
      {title ? (
        <h3 className="text-sm font-bold text-text-primary">{title}</h3>
      ) : null}
      {description ? (
        <p className="mt-1 text-xs leading-6 text-text-secondary">
          {description}
        </p>
      ) : null}
      <ol className="mt-4 space-y-3">
        {questions.map((question, index) => (
          <li
            key={question.id ?? `q-${index}`}
            className="rounded-xl border border-border bg-background/60 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-text-primary">
                {toFarsiNumber(String(index + 1))}. {question.prompt}
              </p>
              <span className="text-[11px] font-medium text-text-secondary">
                {questionTypeLabel(question.questionType)}
                {question.required ? " · اجباری" : " · اختیاری"}
              </span>
            </div>
            {question.config?.options?.length ? (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {coerceChoiceOptions(question.config.options).map((option) => (
                  <li
                    key={option.id ?? option.label}
                    className="rounded-lg border border-border/80 bg-surface px-2 py-0.5 text-[11px] text-text-secondary"
                  >
                    {option.label}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>
    </article>
  );
}