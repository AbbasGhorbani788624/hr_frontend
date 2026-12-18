import { Check, ClipboardList, LoaderCircle } from "lucide-react";
import { useState } from "react";
import type { EvaluationSelfAssessment } from "../../evaluation/api";
import {
  formatEvaluationAiMessageTime,
  selfAssessmentStatusLabel,
} from "../../evaluation/evaluationAiChatFormat";
import { Button } from "../ui/Button";
import { SubmittedSelfAssessmentArtifact } from "./SubmittedSelfAssessmentArtifact";
import { EvaluationQuestionView } from "./EvaluationSelfAssessmentQuestions";

type Props = {
  assessment: EvaluationSelfAssessment;
  isEvaluator: boolean;
  canEditForm: boolean;
  responses: Record<string, unknown>;
  onResponseChange: (questionId: string, value: unknown) => void;
  onSave: () => void;
  onSubmit: () => void;
  isSaving: boolean;
  isSubmitting: boolean;
};

export function SelfAssessmentFormArtifact({
  assessment,
  isEvaluator,
  canEditForm,
  responses,
  onResponseChange,
  onSave,
  onSubmit,
  isSaving,
  isSubmitting,
}: Props) {
  const [expanded, setExpanded] = useState(canEditForm);
  const questions = assessment.formSchema?.questions ?? [];
  const submitted =
    assessment.displayStatus === "SUBMITTED" ||
    assessment.displayStatus === "ANALYZED";

  if (!questions.length && assessment.displayStatus === "NOT_STARTED") {
    return null;
  }

  if (submitted) {
    return (
      <SubmittedSelfAssessmentArtifact
        title={assessment.formSchema?.title ?? "فرم خودارزیابی"}
        submittedAt={assessment.submittedAt}
        questions={questions}
        responses={assessment.responses ?? {}}
        showPrivacyNote={false}
        className="border-primary/20"
      />
    );
  }

  if (!questions.length) {
    return null;
  }

  const missingRequired = questions.some((question) => {
    if (!question.required || !canEditForm) return false;
    const value = responses[question.id ?? ""];
    if (question.questionType === "TEXT") return !String(value ?? "").trim();
    if (question.questionType === "MULTIPLE_CHOICE") {
      return !Array.isArray(value) || value.length === 0;
    }
    return value === null || value === undefined || value === "";
  });

  return (
    <section className="rounded-2xl border border-primary/25 bg-surface p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ClipboardList className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-text-primary">
            {assessment.formSchema?.title ?? "فرم خودارزیابی"}
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            {questions.length} سؤال · وضعیت:{" "}
            {selfAssessmentStatusLabel(assessment.displayStatus)}
            {assessment.updatedAt
              ? ` · به‌روزرسانی ${formatEvaluationAiMessageTime(assessment.updatedAt)}`
              : ""}
          </p>
          {isEvaluator ? (
            <p className="mt-2 text-xs leading-5 text-text-secondary">
              فقط مشاهده — تکمیل و ارسال فقط توسط ارزیابی‌شونده انجام می‌شود.
            </p>
          ) : null}
        </div>
      </div>
      {canEditForm && !expanded ? (
        <div className="mt-4 flex justify-end">
          <Button
            type="button"
            onClick={() => setExpanded(true)}
            className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
          >
            تکمیل فرم خودارزیابی
          </Button>
        </div>
      ) : null}
      {(expanded || isEvaluator || !canEditForm) && questions.length ? (
        <ol className="mt-4 max-h-[min(50vh,480px)] space-y-3 overflow-y-auto overscroll-contain">
          {questions.map((question, index) => (
            <EvaluationQuestionView
              key={question.id ?? `${index}`}
              question={question}
              index={index}
              responses={isEvaluator ? (assessment.responses ?? {}) : responses}
              submitted={!canEditForm}
              onResponseChange={onResponseChange}
            />
          ))}
        </ol>
      ) : null}
      {canEditForm && expanded ? (
        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            onClick={onSave}
            disabled={isSaving || isSubmitting}
            className="h-10 rounded-xl border border-border px-4 text-sm font-semibold"
          >
            {isSaving ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            ذخیرهٔ پیش‌نویس
          </Button>
          <Button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting || isSaving || missingRequired}
            className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {isSubmitting ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="size-4" aria-hidden="true" />
            )}
            ارسال خودارزیابی
          </Button>
        </div>
      ) : null}
      {canEditForm && expanded && missingRequired ? (
        <p className="mt-2 text-xs text-danger" role="status">
          پاسخ سؤال‌های الزامی برای ارسال لازم است.
        </p>
      ) : null}
    </section>
  );
}