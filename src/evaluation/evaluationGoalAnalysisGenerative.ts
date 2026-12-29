import { adaptMockBlocks } from "@/lib/adapters/chat-response.adapter";
import type { GenerativeUIResponse } from "@/core/schema";
import type {
  EvaluationFormQuestion,
  EvaluationPublishedSnapshot,
  EvaluationSelfAssessmentAnalysis,
} from "./api";
import {
  isNormalizedRatingScaleAnswer,
  parseRatingScaleScore,
} from "./evaluationRatingScaleResponse";

const GOAL_CHART_LABEL_MAX = 48;

type FormQuestionWithMeta = EvaluationFormQuestion & {
  metadata?: {
    goalId?: string;
    goalTitle?: string;
  };
};

export type EvaluationAnalysisFormContext = {
  schema?: { questions?: EvaluationFormQuestion[] } | null;
  responses?: Record<string, unknown> | null;
};

export function evaluationAnalysisFormContextFromForm(
  form:
    | {
        formSchema?: { questions?: EvaluationFormQuestion[] } | null;
        responses?: Record<string, unknown> | null;
      }
    | null
    | undefined,
): EvaluationAnalysisFormContext | undefined {
  if (!form?.formSchema && !form?.responses) {
    return undefined;
  }
  return {
    schema: form.formSchema ?? undefined,
    responses: form.responses ?? undefined,
  };
}

function truncateLabel(value: string, max: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) {
    return trimmed;
  }
  return `${trimmed.slice(0, max - 1)}…`;
}

function shortenGoalLabel(title: string | undefined, index: number): string {
  const trimmed = String(title ?? "").trim();
  if (trimmed) {
    return truncateLabel(trimmed, GOAL_CHART_LABEL_MAX);
  }
  return `هدف ${index + 1}`;
}

export function formatSelfAssessmentAnalysisProse(
  analysis: EvaluationSelfAssessmentAnalysis | null | undefined,
): string {
  if (!analysis) {
    return "تحلیل خودارزیابی آماده شد.";
  }
  const lines: string[] = [];
  if (analysis.summary) {
    lines.push(`**جمع‌بندی**\n${analysis.summary}`);
  }
  if (analysis.strengths?.length) {
    lines.push(
      `**نقاط قوت**\n${analysis.strengths.map((s) => `• ${s}`).join("\n")}`,
    );
  }
  if (analysis.growthAreas?.length) {
    lines.push(
      `**حوزه‌های رشد**\n${analysis.growthAreas.map((s) => `• ${s}`).join("\n")}`,
    );
  }
  if (analysis.goalAlignmentNotes) {
    lines.push(`**هم‌راستایی با اهداف**\n${analysis.goalAlignmentNotes}`);
  }
  return lines.length ? lines.join("\n\n") : "تحلیل خودارزیابی آماده شد.";
}

function formatSnapshotAnswer(
  question: EvaluationFormQuestion,
  value: unknown,
): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  if (
    question.questionType === "RATING_SCALE" &&
    isNormalizedRatingScaleAnswer(value)
  ) {
    const label = value.label.trim();
    const desc = value.description ? String(value.description).trim() : "";
    return desc ? `${label} — ${desc}` : label;
  }
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join("، ");
  }
  return String(value);
}

export function extractFinalFormQuestionAnswerRows(
  schema: EvaluationAnalysisFormContext["schema"],
  responses: EvaluationAnalysisFormContext["responses"],
): { question: string; answer: string }[] {
  const questions = Array.isArray(schema?.questions) ? schema.questions : [];
  const answers =
    responses && typeof responses === "object" ? responses : {};

  return questions
    .filter((q) => {
      const meta = (q as FormQuestionWithMeta).metadata;
      return !String(meta?.goalId ?? "").trim();
    })
    .map((question) => {
      const prompt = String(question.prompt ?? question.id ?? "").trim();
      if (!prompt) {
        return null;
      }
      const qid = String(question.id ?? "");
      return {
        question: truncateLabel(prompt, 220),
        answer: truncateLabel(
          formatSnapshotAnswer(question, qid ? answers[qid] : undefined),
          600,
        ),
      };
    })
    .filter((row): row is { question: string; answer: string } => Boolean(row));
}

export function extractGoalRatingRowsFromSchema(
  schema: EvaluationAnalysisFormContext["schema"],
  responses: EvaluationAnalysisFormContext["responses"],
): { goal: string; score: number }[] {
  const questions = Array.isArray(schema?.questions) ? schema.questions : [];
  const answers =
    responses && typeof responses === "object" ? responses : {};

  return questions
    .filter((q) => {
      const meta = (q as FormQuestionWithMeta).metadata;
      return (
        q.questionType === "RATING_SCALE" &&
        String(meta?.goalId ?? "").trim()
      );
    })
    .map((question, index) => {
      const qid = String(question.id ?? "");
      const raw = qid ? answers[qid] : undefined;
      const score = parseRatingScaleScore(raw);
      if (score == null) {
        return null;
      }
      const meta = (question as FormQuestionWithMeta).metadata;
      const title =
        String(meta?.goalTitle ?? "").trim() ||
        String(question.prompt ?? "").trim();
      return {
        goal: shortenGoalLabel(title, index),
        score,
      };
    })
    .filter((row): row is { goal: string; score: number } => Boolean(row));
}

function legacyBlocksToGenerativeResponse(
  messageId: string,
  blocks: unknown[],
): GenerativeUIResponse | null {
  if (!blocks.length) {
    return null;
  }
  const adapted = adaptMockBlocks(messageId, blocks);
  return adapted.success ? adapted.data.response : null;
}

export function buildSelfAssessmentAnalysisGenerativeResponse(
  analysis: EvaluationSelfAssessmentAnalysis,
  formContext?: EvaluationAnalysisFormContext,
): GenerativeUIResponse | null {
  const prose = formatSelfAssessmentAnalysisProse(analysis);
  const ratingRows = extractGoalRatingRowsFromSchema(
    formContext?.schema,
    formContext?.responses,
  );

  const blocks: unknown[] = [
    {
      type: "text",
      content: `## تحلیل خودارزیابی\n\n${prose}`,
    },
  ];

  if (ratingRows.length) {
    blocks.push({
      type: "chart",
      chartType: "bar",
      title: "امتیاز اهداف عملکردی",
      description:
        "مقایسهٔ سطوح انتخاب‌شده برای هر هدف (مقیاس ۱ تا ۵).",
      data: ratingRows,
      xKey: "goal",
      yKey: "score",
    });
  }

  if (analysis.strengths?.length) {
    blocks.push({
      type: "table",
      title: "نقاط قوت",
      columns: [{ key: "item", label: "مورد" }],
      rows: analysis.strengths.map((item) => ({ item: String(item) })),
    });
  }

  if (analysis.growthAreas?.length) {
    blocks.push({
      type: "table",
      title: "حوزه‌های رشد",
      columns: [{ key: "item", label: "مورد" }],
      rows: analysis.growthAreas.map((item) => ({ item: String(item) })),
    });
  }

  return legacyBlocksToGenerativeResponse("self-assessment-analysis", blocks);
}

export type FinalEvaluationReportForUi = {
  title?: string;
  executiveSummary?: string;
  strengths?: string[];
  developmentAreas?: string[];
  goalAlignmentNarrative?: string;
  overallNarrative?: string;
  reviewHighlights?: {
    fairness?: string;
    completeness?: string;
    realism?: string;
  };
};

export function buildFinalEvaluationGenerativeResponse(
  snapshot: EvaluationPublishedSnapshot | FinalEvaluationReportForUi,
  formContext?: EvaluationAnalysisFormContext,
): GenerativeUIResponse | null {
  const title = snapshot.title ?? "نتیجه ارزیابی نهایی";
  const lines = [
    `## ${title}`,
    "",
    snapshot.executiveSummary ?? "",
    "",
  ];
  if (snapshot.overallNarrative) {
    lines.push(snapshot.overallNarrative, "");
  }
  const prose = lines.join("\n").trim();

  const ratingRows = extractGoalRatingRowsFromSchema(
    formContext?.schema,
    formContext?.responses,
  );
  const formAnswerRows = extractFinalFormQuestionAnswerRows(
    formContext?.schema,
    formContext?.responses,
  );

  const blocks: unknown[] = [{ type: "text", content: prose }];

  if (ratingRows.length) {
    blocks.push({
      type: "chart",
      chartType: "bar",
      title: "امتیاز ارزیابی نهایی بر اساس اهداف",
      data: ratingRows,
      xKey: "goal",
      yKey: "score",
    });
  }

  if (formAnswerRows.length) {
    blocks.push({
      type: "table",
      title: "پاسخ‌های فرم ارزیابی نهایی",
      columns: [
        { key: "question", label: "سؤال" },
        { key: "answer", label: "پاسخ" },
      ],
      rows: formAnswerRows,
    });
  }

  const highlights = snapshot.reviewHighlights as
    | FinalEvaluationReportForUi["reviewHighlights"]
    | undefined;
  if (
    highlights &&
    (highlights.fairness || highlights.completeness || highlights.realism)
  ) {
    blocks.push({
      type: "table",
      title: "جمع‌بندی کیفی تحلیل",
      columns: [
        { key: "dimension", label: "بعد" },
        { key: "note", label: "نکته" },
      ],
      rows: [
        highlights.fairness
          ? { dimension: "عدالت", note: String(highlights.fairness) }
          : null,
        highlights.completeness
          ? { dimension: "کامل بودن", note: String(highlights.completeness) }
          : null,
        highlights.realism
          ? { dimension: "واقع‌بینانه بودن", note: String(highlights.realism) }
          : null,
      ].filter(Boolean),
    });
  }

  const strengths = snapshot.strengths ?? [];
  if (strengths.length) {
    blocks.push({
      type: "table",
      title: "نقاط قوت",
      columns: [{ key: "item", label: "مورد" }],
      rows: strengths.map((item) => ({ item: String(item) })),
    });
  }

  const developmentAreas = snapshot.developmentAreas ?? [];
  if (developmentAreas.length) {
    blocks.push({
      type: "table",
      title: "زمینه‌های توسعه",
      columns: [{ key: "item", label: "مورد" }],
      rows: developmentAreas.map((item) => ({ item: String(item) })),
    });
  }

  return legacyBlocksToGenerativeResponse("final-evaluation-analysis", blocks);
}