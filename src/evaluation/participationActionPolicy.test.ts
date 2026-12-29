import { describe, expect, it } from "vitest";
import type { EvaluationParticipationAssignment } from "./api";
import {
  isParticipationResultPublished,
  resolveParticipationAction,
  shouldShowEvaluateeResultWaiting,
} from "./participationActionPolicy";
import {
  participationAssignmentCta,
  participationWorkspaceLinkFromState,
} from "../components/evaluation/participation/participationAssignmentWorkspace";

function assignment(
  partial: Partial<EvaluationParticipationAssignment> &
    Pick<
      EvaluationParticipationAssignment,
      "id" | "participationRole"
    >,
): EvaluationParticipationAssignment {
  return {
    cycleId: "c1",
    status: "ACTIVE",
    relationship: "PEER",
    currentPhase: "INITIAL",
    evaluateeEmployeeId: "ev1",
    evaluatorEmployeeId: "er1",
    evaluatorExternalContactId: null,
    phaseOverdue: false,
    ...partial,
  } as EvaluationParticipationAssignment;
}

const VIEW_RESULT_CTA = "مشاهدهٔ نتیجه";

describe("resolveParticipationAction CTA and waitingOn", () => {
  it("evaluatee COMPLETED with published result and no dev plan gets REQUEST_DEVELOPMENT_PLAN", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "e-pub",
        participationRole: "EVALUATEE",
        status: "COMPLETED",
        currentPhase: "FINAL",
        resultPublishedAt: "2026-06-01T12:00:00.000Z",
        resultStatus: "PUBLISHED",
        developmentPlanStatus: null,
      }),
      "evaluatee",
    );
    expect(state.nextAction).toBe("REQUEST_DEVELOPMENT_PLAN");
    expect(state.ctaLabel).toBe("درخواست برنامه پیشنهادی");
  });

  it("evaluatee COMPLETED with narrative ready goes straight to continue dev plan", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "e-narrative",
        participationRole: "EVALUATEE",
        status: "COMPLETED",
        currentPhase: "FINAL",
        resultPublishedAt: "2026-06-01T12:00:00.000Z",
        resultStatus: "PUBLISHED",
        developmentPlanStatus: "NARRATIVE_READY",
        developmentPlanActionsRequested: false,
      }),
      "evaluatee",
    );
    expect(state.nextAction).toBe("CONTINUE_DEVELOPMENT_PLAN");
    expect(state.ctaLabel).toBe("ادامه برنامه توسعه");
  });

  it("evaluatee COMPLETED with locked dev plan and no open progress gets VIEW_RESULT", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "e-pub-done",
        participationRole: "EVALUATEE",
        status: "COMPLETED",
        currentPhase: "FINAL",
        resultPublishedAt: "2026-06-01T12:00:00.000Z",
        resultStatus: "PUBLISHED",
        developmentPlanStatus: "LOCKED",
        developmentPlanHasOpenProgress: false,
      }),
      "evaluatee",
    );
    expect(state.nextAction).toBe("VIEW_RESULT");
    expect(state.ctaLabel).toBe(VIEW_RESULT_CTA);
  });

  it("evaluatee COMPLETED without published result gets archive CTA", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "e-done",
        participationRole: "EVALUATEE",
        status: "COMPLETED",
        currentPhase: "FINAL",
        resultPublishedAt: null,
        finalFormStatus: "SUBMITTED",
      }),
      "evaluatee",
    );
    expect(state.actionBucket).toBe("COMPLETED");
    expect(state.nextAction).toBe("NONE");
    expect(state.ctaLabel).toBe("مشاهدهٔ سابقه");
    expect(state.ctaLabel).not.toBe(VIEW_RESULT_CTA);
  });

  it("evaluatee ACTIVE FINAL unpublished never gets view-result CTA", () => {
    const waitingEvaluator = resolveParticipationAction(
      assignment({
        id: "e-final",
        participationRole: "EVALUATEE",
        status: "ACTIVE",
        currentPhase: "FINAL",
        selfAssessmentDisplayStatus: "ANALYZED",
        finalFormStatus: null,
      }),
      "evaluatee",
    );
    expect(waitingEvaluator.waitingOn).toBe("EVALUATOR");
    expect(waitingEvaluator.ctaLabel).toBe("در انتظار اقدام ارزیاب");
    expect(waitingEvaluator.ctaLabel).not.toBe(VIEW_RESULT_CTA);
    expect(waitingEvaluator.nextAction).not.toBe("VIEW_RESULT");

    const waitingAnalysis = resolveParticipationAction(
      assignment({
        id: "e-final-submitted",
        participationRole: "EVALUATEE",
        status: "ACTIVE",
        currentPhase: "FINAL",
        finalFormStatus: "SUBMITTED",
      }),
      "evaluatee",
    );
    expect(waitingAnalysis.actionBucket).toBe("WAITING");
    expect(waitingAnalysis.waitingOn).toBe("EVALUATOR");
    expect(waitingAnalysis.ctaLabel).toBe("در انتظار اقدام ارزیاب");
    expect(waitingAnalysis.ctaLabel).not.toBe(VIEW_RESULT_CTA);
  });

  it("treats resultStatus PUBLISHED as published even without evaluatee timestamp", () => {
    expect(
      isParticipationResultPublished({
        resultStatus: "PUBLISHED",
        resultPublishedAt: null,
      }),
    ).toBe(true);
  });

  it("does not allow VIEW_RESULT when resultStatus is not PUBLISHED", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "e-draft-result",
        participationRole: "EVALUATEE",
        status: "COMPLETED",
        currentPhase: "FINAL",
        resultPublishedAt: "2026-06-01T12:00:00.000Z",
        resultStatus: "DRAFT",
      }),
      "evaluatee",
    );
    expect(state.nextAction).not.toBe("VIEW_RESULT");
    expect(state.ctaLabel).not.toBe(VIEW_RESULT_CTA);
    expect(
      isParticipationResultPublished({
        resultPublishedAt: "2026-06-01T12:00:00.000Z",
        resultStatus: "DRAFT",
      }),
    ).toBe(false);
  });

  it("evaluator COMPLETED gets archive CTA", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "r-done",
        participationRole: "EVALUATOR",
        status: "COMPLETED",
        currentPhase: "FINAL",
        finalFormStatus: "SUBMITTED",
      }),
      "evaluator",
    );
    expect(state.actionBucket).toBe("COMPLETED");
    expect(state.ctaLabel).toBe("مشاهدهٔ سابقه");
  });

  it("evaluator ACTIVE FINAL draft form requires completing final evaluation", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "r-draft",
        participationRole: "EVALUATOR",
        status: "ACTIVE",
        currentPhase: "FINAL",
        finalFormStatus: "DRAFT",
      }),
      "evaluator",
    );
    expect(state.actionBucket).toBe("ACTION_REQUIRED");
    expect(state.nextAction).toBe("COMPLETE_FINAL_EVALUATION");
    expect(state.ctaLabel).toBe("تکمیل ارزیابی پایانی");
  });

  it("evaluator ACTIVE FINAL submitted form requires continuing analysis publish", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "r-submitted",
        participationRole: "EVALUATOR",
        status: "ACTIVE",
        currentPhase: "FINAL",
        finalFormStatus: "SUBMITTED",
      }),
      "evaluator",
    );
    expect(state.actionBucket).toBe("ACTION_REQUIRED");
    expect(state.nextAction).toBe("COMPLETE_FINAL_EVALUATION");
    expect(state.ctaLabel).toBe("ادامه: تحلیل و انتشار نتیجه");
  });

  it("evaluator ACTIVE FINAL missing form requires evaluator action", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "r-missing-form",
        participationRole: "EVALUATOR",
        status: "ACTIVE",
        currentPhase: "FINAL",
        finalFormStatus: null,
      }),
      "evaluator",
    );
    expect(state.actionBucket).toBe("ACTION_REQUIRED");
    expect(state.nextAction).toBe("COMPLETE_FINAL_EVALUATION");
    expect(state.ctaLabel).not.toBe(VIEW_RESULT_CTA);
  });

  it("CLOSED assignments stay archival for both roles", () => {
    for (const role of ["EVALUATEE", "EVALUATOR"] as const) {
      const lens = role === "EVALUATEE" ? "evaluatee" : "evaluator";
      const state = resolveParticipationAction(
        assignment({
          id: `closed-${role}`,
          participationRole: role,
          status: "CLOSED",
          currentPhase: "INITIAL",
          failedPhase: "INITIAL",
        }),
        lens,
      );
      expect(state.actionBucket).toBe("CLOSED");
      expect(state.ctaLabel).toBe("مشاهدهٔ سابقه");
    }
  });

  it("self-assessment submitted waits on EVALUATOR", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "e-self",
        participationRole: "EVALUATEE",
        status: "ACTIVE",
        currentPhase: "INITIAL",
        goalsWorkflowStatus: "LOCKED",
        goalsLockedAt: "2026-02-01T00:00:00.000Z",
        selfAssessmentDisplayStatus: "SUBMITTED",
      }),
      "evaluatee",
    );
    expect(state.actionBucket).toBe("WAITING");
    expect(state.waitingOn).toBe("EVALUATOR");
    expect(state.ctaLabel).toBe("در انتظار اقدام ارزیاب");
  });

  it("goal agreement waitingOn matches the real pending actor", () => {
    const evaluateeWaitingAdmin = resolveParticipationAction(
      assignment({
        id: "e-admin",
        participationRole: "EVALUATEE",
        goalsWorkflowStatus: "PENDING_APPROVAL",
        goalsSubmittedForAgreementAt: "2026-01-02T00:00:00.000Z",
        evaluatorGoalsApprovedAt: "2026-01-03T00:00:00.000Z",
        companyAdminGoalsApprovedAt: null,
      }),
      "evaluatee",
    );
    expect(evaluateeWaitingAdmin.waitingOn).toBe("COMPANY_ADMIN");
    expect(evaluateeWaitingAdmin.ctaLabel).toBe("در انتظار تأیید مدیر شرکت");

    const evaluatorWaitingEvaluatee = resolveParticipationAction(
      assignment({
        id: "r-evaluatee",
        participationRole: "EVALUATOR",
        goalsWorkflowStatus: "PENDING_APPROVAL",
        goalsSubmittedForAgreementAt: "2026-01-02T00:00:00.000Z",
        evaluatorGoalsApprovedAt: "2026-01-03T00:00:00.000Z",
        companyAdminGoalsApprovedAt: "2026-01-04T00:00:00.000Z",
        evaluateeGoalsApprovedAt: null,
      }),
      "evaluator",
    );
    expect(evaluatorWaitingEvaluatee.waitingOn).toBe("EVALUATEE");
    expect(evaluatorWaitingEvaluatee.ctaLabel).toBe(
      "در انتظار اقدام ارزیابی‌شونده",
    );
  });

  it("evaluator waits on evaluatee until self-assessment is analyzed", () => {
    const waitingForm = resolveParticipationAction(
      assignment({
        id: "r-self-draft",
        participationRole: "EVALUATOR",
        status: "ACTIVE",
        currentPhase: "INITIAL",
        goalsWorkflowStatus: "LOCKED",
        goalsLockedAt: "2026-02-01T00:00:00.000Z",
        selfAssessmentDisplayStatus: "DRAFT",
      }),
      "evaluator",
    );
    expect(waitingForm.actionBucket).toBe("WAITING");
    expect(waitingForm.waitingOn).toBe("EVALUATEE");

    const waitingAi = resolveParticipationAction(
      assignment({
        id: "r-self-submitted",
        participationRole: "EVALUATOR",
        status: "ACTIVE",
        currentPhase: "INITIAL",
        goalsWorkflowStatus: "LOCKED",
        goalsLockedAt: "2026-02-01T00:00:00.000Z",
        selfAssessmentDisplayStatus: "SUBMITTED",
      }),
      "evaluator",
    );
    expect(waitingAi.actionBucket).toBe("WAITING");
    expect(waitingAi.waitingOn).toBe("EVALUATEE");
    expect(waitingAi.hintFa).toContain("تحلیل خودارزیابی");
  });

  it("evaluatee waiting for evaluator goals does not use view-result CTA", () => {
    const state = resolveParticipationAction(
      assignment({
        id: "e-wait-goals",
        participationRole: "EVALUATEE",
        status: "ACTIVE",
        currentPhase: "INITIAL",
      }),
      "evaluatee",
    );
    expect(state.waitingOn).toBe("EVALUATOR");
    expect(state.ctaLabel).toBe("در انتظار اقدام ارزیاب");
  });
});

describe("participationAssignmentCta", () => {
  it("uses the same action policy CTA and ignores workspace tab", () => {
    const item = assignment({
      id: "e-final-cta",
      participationRole: "EVALUATEE",
      status: "ACTIVE",
      currentPhase: "FINAL",
      finalFormStatus: "SUBMITTED",
    });
    const policy = resolveParticipationAction(item, "evaluatee");
    expect(participationAssignmentCta(item, "END")).toBe(policy.ctaLabel);
    expect(participationAssignmentCta(item, "END")).not.toBe(VIEW_RESULT_CTA);
    expect(participationWorkspaceLinkFromState(item).cta).toBe(policy.ctaLabel);
  });
});

describe("shouldShowEvaluateeResultWaiting", () => {
  it("shows waiting only when the form is submitted and result is unpublished", () => {
    expect(
      shouldShowEvaluateeResultWaiting({
        resultStatus: "DRAFT",
        finalFormStatus: "SUBMITTED",
      }),
    ).toBe(true);
    expect(
      shouldShowEvaluateeResultWaiting({
        resultStatus: "PUBLISHED",
        finalFormStatus: "SUBMITTED",
      }),
    ).toBe(false);
    expect(
      shouldShowEvaluateeResultWaiting({
        resultStatus: null,
        finalFormStatus: "DRAFT",
      }),
    ).toBe(false);
    expect(
      shouldShowEvaluateeResultWaiting({
        resultStatus: undefined,
        finalFormStatus: null,
      }),
    ).toBe(false);
  });
});
