import type {
  EvaluationFormQuestion,
  EvaluationFormQuestionConfig,
  EvaluationFormQuestionInput,
  EvaluationFormQuestionType,
  EvaluationFormRelationship,
  EvaluationFormTemplate,
} from "../../evaluation/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

export const evaluationRelationships: {
  value: EvaluationFormRelationship;
  label: string;
}[] = [
  { value: "BOTTOM_UP", label: "از پایین به بالا" },
  { value: "PEER", label: "همکار" },
  { value: "INTERNAL_CUSTOMER", label: "مشتری داخلی" },
  { value: "EXTERNAL_CUSTOMER", label: "مشتری خارجی" },
];

export const evaluationQuestionTypes: {
  value: EvaluationFormQuestionType;
  label: string;
}[] = [
  { value: "TEXT", label: "پاسخ متنی" },
  { value: "SINGLE_CHOICE", label: "انتخاب یک گزینه" },
  { value: "MULTIPLE_CHOICE", label: "انتخاب چند گزینه" },
  { value: "YES_NO", label: "بله / خیر" },
  { value: "RATING_SCALE", label: "مقیاس امتیاز" },
];

export const evaluationTemplateFieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export const evaluationTemplateTextAreaClassName =
  "mt-1 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export type QuestionDraft = EvaluationFormQuestion & { clientKey: string };

let clientQuestionCounter = 0;

export function newClientKey() {
  clientQuestionCounter += 1;
  return `question-${clientQuestionCounter}`;
}

export function newQuestion(
  questionType: EvaluationFormQuestionType = "TEXT",
): QuestionDraft {
  return {
    clientKey: newClientKey(),
    questionType,
    prompt: "",
    required: true,
    config:
      questionType === "SINGLE_CHOICE" || questionType === "MULTIPLE_CHOICE"
        ? { options: [{ label: "" }, { label: "" }] }
        : questionType === "RATING_SCALE"
          ? { min: 1, max: 5 }
          : {},
  };
}

export function toQuestionDraft(question: EvaluationFormQuestion): QuestionDraft {
  return { ...question, clientKey: question.id ?? newClientKey() };
}

export function questionInput(question: QuestionDraft): EvaluationFormQuestionInput {
  return {
    questionType: question.questionType,
    prompt: question.prompt,
    required: question.required,
    config: question.config,
  };
}

export function validateEvaluationQuestions(questions: QuestionDraft[]) {
  for (const [index, question] of questions.entries()) {
    if (!question.prompt.trim()) {
      return `متن سؤال ${toFarsiNumber(String(index + 1))} الزامی است.`;
    }

    if (
      question.questionType === "SINGLE_CHOICE" ||
      question.questionType === "MULTIPLE_CHOICE"
    ) {
      const options = question.config.options ?? [];
      if (
        options.length < 2 ||
        options.some((option) => !option.label.trim())
      ) {
        return `سؤال ${toFarsiNumber(String(index + 1))} باید دست‌کم دو گزینهٔ دارای متن داشته باشد.`;
      }
    }

    if (question.questionType === "RATING_SCALE") {
      const min = question.config.min;
      const max = question.config.max;
      if (
        !Number.isInteger(min) ||
        !Number.isInteger(max) ||
        min === undefined ||
        max === undefined ||
        min < 0 ||
        max <= min ||
        max - min > 20
      ) {
        return `بازهٔ امتیاز سؤال ${toFarsiNumber(String(index + 1))} معتبر نیست.`;
      }
    }
  }
  return null;
}

export function templateStatusLabel(status: EvaluationFormTemplate["status"]) {
  if (status === "PUBLISHED") return "منتشرشده";
  return "پیش‌نویس";
}

export function templateStatusClass(status: EvaluationFormTemplate["status"]) {
  if (status === "PUBLISHED") return "bg-success/10 text-success";
  return "bg-warning/10 text-warning";
}

export function templateCanDelete(template: EvaluationFormTemplate) {
  return template.status === "DRAFT" && !template.usage?.isUsed;
}

export function formatEvaluationTemplateDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
    new Date(value),
  );
}

export function moveQuestionDraft(
  questions: QuestionDraft[],
  index: number,
  direction: -1 | 1,
) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= questions.length) {
    return questions;
  }
  const nextQuestions = [...questions];
  [nextQuestions[index], nextQuestions[nextIndex]] = [
    nextQuestions[nextIndex],
    nextQuestions[index],
  ];
  return nextQuestions;
}

export function defaultConfigForQuestionType(
  questionType: EvaluationFormQuestionType,
): EvaluationFormQuestionConfig {
  if (questionType === "SINGLE_CHOICE" || questionType === "MULTIPLE_CHOICE") {
    return { options: [{ label: "" }, { label: "" }] };
  }
  if (questionType === "RATING_SCALE") {
    return { min: 1, max: 5 };
  }
  return {};
}