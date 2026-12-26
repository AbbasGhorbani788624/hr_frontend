import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Textarea } from "../ui/Textarea";
import type { EvaluationFormQuestionType } from "../../evaluation/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  defaultConfigForQuestionType,
  evaluationQuestionTypes,
  evaluationTemplateFieldClassName,
  evaluationTemplateTextAreaClassName,
  moveQuestionDraft,
  newQuestion,
  type QuestionDraft,
} from "./evaluationTemplateFormShared";
import { coerceChoiceOptions } from "./EvaluationSelfAssessmentQuestions";

type Props = {
  questions: QuestionDraft[];
  onChange: (questions: QuestionDraft[]) => void;
  readOnly?: boolean;
};

export function EvaluationTemplateQuestionsEditor({
  questions,
  onChange,
  readOnly = false,
}: Props) {
  if (readOnly) {
    return (
      <ol className="space-y-3">
        {questions.map((question, index) => (
          <li
            key={question.clientKey}
            className="rounded-xl border border-border bg-background/60 p-4"
          >
            <p className="font-semibold text-text-primary">
              {toFarsiNumber(String(index + 1))}. {question.prompt}
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              {
                evaluationQuestionTypes.find(
                  (t) => t.value === question.questionType,
                )?.label
              }
              {question.required ? " · اجباری" : " · اختیاری"}
            </p>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-text-primary">سؤال‌ها</p>
        <Button
          type="button"
          onClick={() => onChange([...questions, newQuestion()])}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/30 px-3 text-xs font-semibold text-primary hover:bg-primary-light/20"
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن سؤال
        </Button>
      </div>
      {questions.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-background/40 p-6 text-center text-sm text-text-secondary">
          حداقل یک سؤال اضافه کنید تا بتوانید قالب را ذخیره یا منتشر کنید.
        </p>
      ) : (
        <ul className="max-h-[min(52vh,28rem)] space-y-3 overflow-y-auto overscroll-contain pe-1">
          {questions.map((question, index) => (
            <QuestionCard
              key={question.clientKey}
              question={question}
              index={index}
              count={questions.length}
              onChangeFn={(updater) =>
                onChange(
                  questions.map((item) =>
                    item.clientKey === question.clientKey
                      ? updater(item)
                      : item,
                  ),
                )
              }
              onMove={(direction) =>
                onChange(moveQuestionDraft(questions, index, direction))
              }
              onRemove={() =>
                onChange(
                  questions.filter(
                    (item) => item.clientKey !== question.clientKey,
                  ),
                )
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function QuestionCard({
  question,
  index,
  count,
  onChangeFn,
  onMove,
  onRemove,
}: {
  question: QuestionDraft;
  index: number;
  count: number;
  onChangeFn: (updater: (current: QuestionDraft) => QuestionDraft) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  const changeType = (questionType: EvaluationFormQuestionType) => {
    onChangeFn((current) => ({
      ...current,
      questionType,
      config: defaultConfigForQuestionType(questionType),
    }));
  };

  const options = coerceChoiceOptions(question.config.options);

  return (
    <li className="rounded-xl border border-border bg-surface p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-sm font-bold text-text-primary">
          سؤال {toFarsiNumber(String(index + 1))}
        </h4>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label="انتقال سؤال به بالا"
            className="size-9 rounded-lg border border-border text-text-secondary disabled:opacity-40"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === count - 1}
            aria-label="انتقال سؤال به پایین"
            className="size-9 rounded-lg border border-border text-text-secondary disabled:opacity-40"
          >
            <ArrowDown className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            onClick={onRemove}
            aria-label="حذف سؤال"
            className="size-9 rounded-lg border border-danger/30 text-danger hover:bg-danger/5"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-text-secondary">
          نوع سؤال
          <Select
            value={question.questionType}
            onChange={(event) =>
              changeType(event.currentTarget.value as EvaluationFormQuestionType)
            }
            className={evaluationTemplateFieldClassName}
          >
            {evaluationQuestionTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm text-text-primary">
          <input
            type="checkbox"
            checked={question.required}
            onChange={(event) =>
              onChangeFn((current) => ({
                ...current,
                required: event.currentTarget.checked,
              }))
            }
            className="size-4 accent-primary"
          />
          پاسخ اجباری است
        </label>
      </div>
      <label className="mt-3 block text-xs font-semibold text-text-secondary">
        متن سؤال
        <Textarea
          required
          maxLength={5000}
          value={question.prompt}
          onChange={(event) =>
            onChangeFn((current) => ({
              ...current,
              prompt: event.currentTarget.value,
            }))
          }
          className={evaluationTemplateTextAreaClassName}
          placeholder="سؤال را بنویسید"
        />
      </label>

      {question.questionType === "SINGLE_CHOICE" ||
      question.questionType === "MULTIPLE_CHOICE" ? (
        <fieldset className="mt-4 rounded-xl bg-background p-3">
          <legend className="px-1 text-xs font-semibold text-text-secondary">
            گزینه‌ها
          </legend>
          <div className="space-y-2">
            {options.map((option, optionIndex) => (
              <div
                key={option.id ?? `${question.clientKey}-option-${optionIndex}`}
                className="flex items-center gap-2"
              >
                <Input
                  required
                  maxLength={120}
                  value={option.label}
                  onChange={(event) => {
                    const label = event.currentTarget.value;
                    onChangeFn((current) => ({
                      ...current,
                      config: {
                        ...current.config,
                        options: coerceChoiceOptions(current.config.options).map(
                          (o, i) => (i === optionIndex ? { ...o, label } : o),
                        ),
                      },
                    }));
                  }}
                  className={evaluationTemplateFieldClassName}
                  placeholder={`گزینهٔ ${toFarsiNumber(String(optionIndex + 1))}`}
                />
                <Button
                  type="button"
                  onClick={() =>
                    onChangeFn((current) => ({
                      ...current,
                      config: {
                        ...current.config,
                        options: (current.config.options ?? []).filter(
                          (_, i) => i !== optionIndex,
                        ),
                      },
                    }))
                  }
                  disabled={options.length <= 2}
                  className="size-9 shrink-0 rounded-lg border border-danger/30 text-danger disabled:opacity-40"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
          <Button
            type="button"
            onClick={() =>
              onChangeFn((current) => ({
                ...current,
                config: {
                  ...current.config,
                  options: [...(current.config.options ?? []), { label: "" }],
                },
              }))
            }
            className="mt-3 h-8 rounded-lg border border-border px-3 text-xs font-medium text-text-secondary"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            افزودن گزینه
          </Button>
        </fieldset>
      ) : null}

      {question.questionType === "RATING_SCALE" ? (
        <fieldset className="mt-4 grid gap-3 rounded-xl bg-background p-3 sm:grid-cols-2">
          <legend className="px-1 text-xs font-semibold text-text-secondary">
            تنظیم مقیاس امتیاز
          </legend>
          <label className="text-xs font-semibold text-text-secondary">
            حداقل
            <Input
              type="number"
              step="1"
              value={question.config.min ?? ""}
              onChange={(event) => {
                const rawValue = event.currentTarget.value;
                onChangeFn((current) => ({
                  ...current,
                  config: {
                    ...current.config,
                    min: rawValue ? Number(rawValue) : undefined,
                  },
                }));
              }}
              className={evaluationTemplateFieldClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            حداکثر
            <Input
              type="number"
              step="1"
              value={question.config.max ?? ""}
              onChange={(event) => {
                const rawValue = event.currentTarget.value;
                onChangeFn((current) => ({
                  ...current,
                  config: {
                    ...current.config,
                    max: rawValue ? Number(rawValue) : undefined,
                  },
                }));
              }}
              className={evaluationTemplateFieldClassName}
            />
          </label>
        </fieldset>
      ) : null}
    </li>
  );
}