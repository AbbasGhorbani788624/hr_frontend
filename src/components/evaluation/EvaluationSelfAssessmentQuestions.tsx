import type { EvaluationFormQuestion } from "../../evaluation/api";
import {
  isNormalizedRatingScaleAnswer,
  parseRatingScaleScore,
} from "../../evaluation/evaluationRatingScaleResponse";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Textarea } from "../ui/Textarea";

const textAreaClassName =
  "mt-1 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

type ChoiceOption = { id: string; label: string };

/** API schema may use string options (AI) or { id, label } (templates). */
export function coerceChoiceOptions(
  raw: EvaluationFormQuestion["config"]["options"],
): ChoiceOption[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((entry, index) => {
    if (typeof entry === "string") {
      const label = entry.trim();
      return { id: label, label };
    }
    const label =
      typeof entry?.label === "string" ? entry.label.trim() : "";
    const id =
      typeof entry?.id === "string" && entry.id.length > 0
        ? entry.id
        : label || `option-${index}`;
    return { id, label };
  });
}

export function formatEvaluationQuestionAnswer(
  question: EvaluationFormQuestion,
  value: unknown,
): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }
  if (question.questionType === "YES_NO") {
    return value === true ? "بله" : "خیر";
  }
  if (question.questionType === "SINGLE_CHOICE") {
    const options = coerceChoiceOptions(question.config.options);
    const id = typeof value === "string" ? value : null;
    const option = id ? options.find((item) => item.id === id) : undefined;
    return option?.label ?? (typeof value === "string" ? value : "");
  }
  if (question.questionType === "MULTIPLE_CHOICE") {
    const selected = Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
    const options = coerceChoiceOptions(question.config.options);
    const labels = options
      .filter((option) => selected.includes(option.id))
      .map((option) => option.label)
      .filter(Boolean);
    if (labels.length) return labels.join("، ");
    return selected.join("، ");
  }
  if (question.questionType === "RATING_SCALE") {
    if (isNormalizedRatingScaleAnswer(value)) {
      const desc = value.description ? String(value.description).trim() : "";
      const base = `${value.label} (${toFarsiNumber(String(value.score))})`;
      return desc ? `${base} — ${desc}` : base;
    }
    const score = parseRatingScaleScore(value);
    return score != null ? `امتیاز ${toFarsiNumber(String(score))}` : "";
  }
  return String(value);
}

export function EvaluationQuestionView({
  question,
  index,
  responses,
  submitted = false,
  onResponseChange,
}: {
  question: EvaluationFormQuestion;
  index: number;
  responses: Record<string, unknown>;
  submitted?: boolean;
  onResponseChange: (questionId: string, value: unknown) => void;
}) {
  const questionId = question.id ?? "";
  const value = responses[questionId];

  return (
    <li className="rounded-xl border border-border p-4">
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-bold text-primary">
          {toFarsiNumber(String(index + 1))}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-6 text-text-primary">
            {question.prompt}
            {question.required ? (
              <span className="mr-1 text-danger" aria-label="الزامی">
                *
              </span>
            ) : null}
          </p>
          {submitted ? (
            <EvaluationReadOnlyAnswer question={question} value={value} />
          ) : (
            <EvaluationEditableAnswer
              question={question}
              value={value}
              onChange={(nextValue) => onResponseChange(questionId, nextValue)}
            />
          )}
        </div>
      </div>
    </li>
  );
}

function EvaluationEditableAnswer({
  question,
  value,
  onChange,
}: {
  question: EvaluationFormQuestion;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  if (question.questionType === "TEXT") {
    return (
      <Textarea
        value={typeof value === "string" ? value : ""}
        maxLength={5000}
        onChange={(event) => onChange(event.currentTarget.value)}
        className={`${textAreaClassName} mt-3`}
        placeholder="پاسخ خود را بنویسید."
      />
    );
  }

  if (question.questionType === "YES_NO") {
    return (
      <div className="mt-3 flex gap-2">
        {[
          { value: true, label: "بله" },
          { value: false, label: "خیر" },
        ].map((option) => (
          <button
            key={String(option.value)}
            type="button"
            onClick={() => onChange(option.value)}
            className={`h-9 rounded-lg border px-4 text-sm ${
              value === option.value
                ? "border-primary bg-primary/10 font-semibold text-primary"
                : "border-border text-text-secondary"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    );
  }

  if (question.questionType === "SINGLE_CHOICE") {
    const options = coerceChoiceOptions(question.config.options);
    return (
      <div className="mt-3 space-y-2">
        {options.map((option) => (
          <label
            key={option.id ?? option.label}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-text-primary"
          >
            <input
              type="radio"
              name={`question-${question.id}`}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
              className="accent-[var(--primary)]"
            />
            {option.label}
          </label>
        ))}
      </div>
    );
  }

  if (question.questionType === "MULTIPLE_CHOICE") {
    const selected = Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
    const options = coerceChoiceOptions(question.config.options);
    return (
      <div className="mt-3 space-y-2">
        {options.map((option) => (
          <label
            key={option.id ?? option.label}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-text-primary"
          >
            <input
              type="checkbox"
              checked={Boolean(option.id && selected.includes(option.id))}
              onChange={(event) => {
                if (!option.id) return;
                const next = event.currentTarget.checked
                  ? [...selected, option.id]
                  : selected.filter((id) => id !== option.id);
                onChange(Array.from(new Set(next)));
              }}
              className="accent-[var(--primary)]"
            />
            {option.label}
          </label>
        ))}
      </div>
    );
  }

  if (question.questionType === "RATING_SCALE") {
    const min = question.config.min ?? 1;
    const max = question.config.max ?? 5;
    const selectedScore = parseRatingScaleScore(value);
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map(
          (score) => (
            <button
              key={score}
              type="button"
              onClick={() => onChange(score)}
              className={`flex size-10 items-center justify-center rounded-lg border text-sm font-bold ${
                selectedScore === score
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-background text-text-primary"
              }`}
              aria-label={`امتیاز ${toFarsiNumber(String(score))}`}
            >
              {toFarsiNumber(String(score))}
            </button>
          ),
        )}
      </div>
    );
  }

  return null;
}

function EvaluationReadOnlyAnswer({
  question,
  value,
}: {
  question: EvaluationFormQuestion;
  value: unknown;
}) {
  const formatted = formatEvaluationQuestionAnswer(question, value);
  if (!formatted) {
    return (
      <p className="mt-2 text-sm text-text-secondary">پاسخ ثبت نشده است.</p>
    );
  }
  if (question.questionType === "RATING_SCALE") {
    return (
      <p className="mt-2 text-sm font-bold text-primary">{formatted}</p>
    );
  }
  if (question.questionType === "YES_NO") {
    return (
      <p className="mt-2 text-sm font-medium text-text-primary">{formatted}</p>
    );
  }
  return (
    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-primary">
      {formatted}
    </p>
  );
}