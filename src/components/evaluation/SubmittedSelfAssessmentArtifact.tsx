import type { EvaluationFormQuestion } from "../../evaluation/api";

export type SubmittedSelfAssessmentArtifactProps = {
  title?: string;
  submittedAt?: string | null;
  questions: EvaluationFormQuestion[];
  /** Final snapshot from GET .../self-assessment (evaluatee or evaluator). */
  responses: Record<string, unknown>;
  className?: string;
  showPrivacyNote?: boolean;
};

export function SubmittedSelfAssessmentArtifact({
  title,
  submittedAt,
  questions,
  responses,
  className = "",
  showPrivacyNote = true,
}: SubmittedSelfAssessmentArtifactProps) {
  return (
    <section
      className={`rounded-2xl border border-border bg-surface p-5 shadow-sm ${className}`}
    >
      {title ? (
        <h1 className="font-bold text-text-primary">{title}</h1>
      ) : null}
      {submittedAt && title ? (
        <p className="mt-1 text-xs text-success">
          ارسال‌شده · {formatSubmittedAt(submittedAt)}
        </p>
      ) : null}
      {showPrivacyNote ? (
        <p className="mt-1 text-xs text-text-secondary">
          فقط نسخهٔ ارسال‌شدهٔ فرم نمایش داده می‌شود. تاریخچهٔ گفت‌وگوی خصوصی
          ارزیابی‌شونده با AI در دسترس نیست.
        </p>
      ) : null}
      {questions.length ? (
        <ol className="mt-4 space-y-3">
          {questions.map((question, index) => (
            <li
              key={question.id ?? `${index}`}
              className="rounded-xl border border-border p-4"
            >
              <p className="text-sm font-semibold text-text-primary">
                {question.prompt}
              </p>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                {formatSubmittedAnswer(responses[question.id ?? ""])}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-text-secondary">
          پاسخ‌های فرم در دسترس نیست.
        </p>
      )}
    </section>
  );
}

function formatSubmittedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatSubmittedAnswer(value: unknown) {
  if (value == null || value === "") {
    return "—";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "boolean") {
    return value ? "بله" : "خیر";
  }
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join("، ");
  }
  return JSON.stringify(value);
}