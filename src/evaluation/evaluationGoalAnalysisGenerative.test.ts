import { describe, expect, it } from "vitest";
import {
  buildFinalEvaluationGenerativeResponse,
  buildSelfAssessmentAnalysisGenerativeResponse,
  extractGoalRatingRowsFromSchema,
} from "./evaluationGoalAnalysisGenerative";

describe("evaluationGoalAnalysisGenerative", () => {
  it("builds chart block from goal rating questions", () => {
    const rows = extractGoalRatingRowsFromSchema(
      {
        questions: [
          {
            id: "g1",
            questionType: "RATING_SCALE",
            prompt: "هدف اول",
            required: true,
            config: { min: 1, max: 5 },
            metadata: { goalId: "goal-1", goalTitle: "افزایش فروش" },
          },
        ],
      },
      { g1: 4 },
    );
    expect(rows).toEqual([{ goal: "افزایش فروش", score: 4 }]);
  });

  it("returns generative response with chart for self-assessment", () => {
    const response = buildSelfAssessmentAnalysisGenerativeResponse(
      {
        summary: "جمع‌بندی کوتاه",
        strengths: ["نقطه قوت"],
        growthAreas: ["رشد"],
        goalAlignmentNotes: "هم‌راستا",
      },
      {
        schema: {
          questions: [
            {
              id: "g1",
              questionType: "RATING_SCALE",
              prompt: "هدف",
              required: true,
              config: {},
              metadata: { goalId: "x", goalTitle: "هدف الف" },
            },
          ],
        },
        responses: { g1: 3 },
      },
    );
    expect(response?.blocks.some((b) => b.type === "chart")).toBe(true);
    expect(response?.blocks.some((b) => b.type === "table")).toBe(true);
  });

  it("returns generative response for published final snapshot", () => {
    const response = buildFinalEvaluationGenerativeResponse(
      {
        version: 1,
        relationship: "TOP_DOWN",
        title: "نتیجه",
        executiveSummary: "خلاصه",
        strengths: ["قوت"],
        developmentAreas: ["توسعه"],
        goalAlignmentNarrative: "",
        overallNarrative: "",
        reviewHighlights: {},
      },
      undefined,
    );
    expect(response?.blocks.length).toBeGreaterThan(0);
  });
});