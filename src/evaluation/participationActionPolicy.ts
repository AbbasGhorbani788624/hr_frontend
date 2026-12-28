import type { SelfAssessmentDisplayStatus } from "./api";
import type { EvaluationParticipationAssignment } from "./api";
import { isInitialPhaseEditable } from "./evaluationAssignmentInitialPhase";
import { getFinalFormSubmitterRole } from "./evaluationFinalFormPolicy";
import type { AssignmentWorkspaceTab } from "../components/evaluation/evaluationAssignmentWorkspace";
import { defaultTabForPhase } from "../components/evaluation/evaluationAssignmentWorkspace";

export type ActionBucket =
  | "ACTION_REQUIRED"
  | "WAITING"
  | "COMPLETED"
  | "CLOSED";

export type NextAction =
  | "PROPOSE_GOALS"
  | "APPROVE_GOALS"
  | "COMPLETE_SELF_ASSESSMENT"
  | "REVIEW_SELF_ASSESSMENT"
  | "COMPLETE_FINAL_EVALUATION"
  | "VIEW_RESULT"
  | "REQUEST_DEVELOPMENT_PLAN"
  | "REQUEST_DEVELOPMENT_ACTIONS"
  | "CONTINUE_DEVELOPMENT_PLAN"
  | "UPDATE_DEVELOPMENT_PROGRESS"
  | "VIEW_DEVELOPMENT_PLAN"
  | "WAITING"
  | "NONE";

export type WaitingOn = "EVALUATOR" | "EVALUATEE" | "COMPANY_ADMIN" | "SYSTEM";

export type ParticipationPolicyLens = "evaluatee" | "evaluator" | "admin";

export type ParticipationGoalsFields = {
  goalsSubmittedForAgreementAt?: string | null;
  goalsWorkflowStatus?:
    | "DRAFT"
    | "PENDING_APPROVAL"
    | "LOCKED"
    | "REJECTED_BY_EVALUATEE"
    | null;
  evaluatorGoalsApprovedAt?: string | null;
  companyAdminGoalsApprovedAt?: string | null;
  evaluateeGoalsApprovedAt?: string | null;
  evaluateeGoalsRejectedAt?: string | null;
  goalsLockedAt?: string | null;
};

export type ParticipationPolicyAssignment = EvaluationParticipationAssignment &
  ParticipationGoalsFields;

/** Optional overrides; workbench fields on assignment are used when omitted. */
export type ParticipationPolicyEnrichment = {
  resultPublishedAt?: string | null;
  resultStatus?: "DRAFT" | "PUBLISHED" | null;
  finalFormStatus?: "DRAFT" | "SUBMITTED" | null;
  developmentPlanStatus?:
    | import("./api").DevelopmentPlanDisplayStatus
    | null;
  developmentPlanHasOpenProgress?: boolean;
  developmentPlanActionsRequested?: boolean;
};

export function mergeParticipationPolicyEnrichment(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment = {},
): ParticipationPolicyEnrichment {
  return {
    finalFormStatus:
      enrichment.finalFormStatus !== undefined
        ? enrichment.finalFormStatus
        : (assignment.finalFormStatus ?? undefined),
    resultPublishedAt:
      enrichment.resultPublishedAt !== undefined
        ? enrichment.resultPublishedAt
        : (assignment.resultPublishedAt ?? undefined),
    resultStatus:
      enrichment.resultStatus !== undefined
        ? enrichment.resultStatus
        : (assignment.resultStatus ?? undefined),
    developmentPlanStatus:
      enrichment.developmentPlanStatus !== undefined
        ? enrichment.developmentPlanStatus
        : (assignment.developmentPlanStatus ?? undefined),
    developmentPlanHasOpenProgress:
      enrichment.developmentPlanHasOpenProgress !== undefined
        ? enrichment.developmentPlanHasOpenProgress
        : (assignment.developmentPlanHasOpenProgress ?? undefined),
    developmentPlanActionsRequested:
      enrichment.developmentPlanActionsRequested !== undefined
        ? enrichment.developmentPlanActionsRequested
        : (assignment.developmentPlanActionsRequested ?? undefined),
  };
}

function resolveDevelopmentPlanStatus(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment,
): import("./api").DevelopmentPlanDisplayStatus {
  const merged = mergeParticipationPolicyEnrichment(assignment, enrichment);
  const raw = merged.developmentPlanStatus;
  if (!raw || raw === "NOT_REQUESTED") {
    return "NOT_REQUESTED";
  }
  return raw;
}

function resolveEvaluateeDevelopmentPlanParticipation(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment,
): FinalizePartial | null {
  if (!isParticipationResultPublished(enrichment)) {
    return null;
  }
  const planStatus = resolveDevelopmentPlanStatus(assignment, enrichment);
  if (planStatus === "NOT_REQUESTED") {
    return {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "REQUEST_DEVELOPMENT_PLAN",
      waitingOn: null,
      hintFaOverride:
        "پس از انتشار نتیجه می‌توانید برنامه توسعه فردی درخواست کنید",
    };
  }
  if (
    planStatus === "GENERATING_NARRATIVE" ||
    planStatus === "GENERATING_ACTIONS"
  ) {
    return {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "SYSTEM",
      hintFaOverride: "برنامه توسعه در حال آماده‌سازی توسط هوش مصنوعی است",
    };
  }
  if (planStatus === "FAILED") {
    return {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "REQUEST_DEVELOPMENT_PLAN",
      waitingOn: null,
      hintFaOverride: "تهیه پیش‌نویس برنامه ناموفق بود؛ دوباره درخواست دهید",
    };
  }
  if (planStatus === "NARRATIVE_READY") {
    const merged = mergeParticipationPolicyEnrichment(assignment, enrichment);
    if (!merged.developmentPlanActionsRequested) {
      return {
        actionBucket: "ACTION_REQUIRED",
        nextAction: "REQUEST_DEVELOPMENT_ACTIONS",
        waitingOn: null,
        hintFaOverride:
          "پیش‌نویس برنامه را بخوانید؛ سپس درخواست تولید اقدامات دهید",
      };
    }
    return {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "CONTINUE_DEVELOPMENT_PLAN",
      waitingOn: null,
      hintFaOverride: "توضیحات اجرا را وارد کنید و اقدامات را تولید کنید",
    };
  }
  if (planStatus === "ACTIONS_DRAFT") {
    return {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "CONTINUE_DEVELOPMENT_PLAN",
      waitingOn: null,
      hintFaOverride:
        "اقدامات آماده است؛ تاریخ‌ها را بازبینی و برنامه را تأیید کنید",
    };
  }
  if (planStatus === "LOCKED") {
    const merged = mergeParticipationPolicyEnrichment(assignment, enrichment);
    if (merged.developmentPlanHasOpenProgress) {
      return {
        actionBucket: "ACTION_REQUIRED",
        nextAction: "UPDATE_DEVELOPMENT_PROGRESS",
        waitingOn: null,
        hintFaOverride: "پیشرفت اقدامات برنامه توسعه را به‌روز کنید",
      };
    }
  }
  return null;
}

function resolveEvaluatorDevelopmentPlanParticipation(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment,
): FinalizePartial | null {
  if (!isParticipationResultPublished(enrichment)) {
    return null;
  }
  const planStatus = resolveDevelopmentPlanStatus(assignment, enrichment);
  if (planStatus === "NOT_REQUESTED" || planStatus === "FAILED") {
    return null;
  }
  if (
    planStatus === "GENERATING_NARRATIVE" ||
    planStatus === "GENERATING_ACTIONS"
  ) {
    return {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATEE",
      hintFaOverride: "ارزیابی‌شونده در حال تهیه برنامه توسعه فردی است",
    };
  }
  return {
    actionBucket: "WAITING",
    nextAction: "VIEW_DEVELOPMENT_PLAN",
    waitingOn: "EVALUATEE",
    hintFaOverride: "مشاهده برنامه توسعه فردی و پیشرفت اقدامات ارزیابی‌شونده",
  };
}

/** Kartable `resultPublishedAt` is set only for evaluatee + PUBLISHED. */
export function isParticipationResultPublished(
  enrichment: ParticipationPolicyEnrichment,
): boolean {
  if (
    enrichment.resultStatus != null &&
    enrichment.resultStatus !== "PUBLISHED"
  ) {
    return false;
  }
  return Boolean(enrichment.resultPublishedAt);
}

export function shouldShowEvaluateeResultWaiting(options: {
  resultStatus?: "DRAFT" | "PUBLISHED" | null;
  finalFormStatus?: "DRAFT" | "SUBMITTED" | null;
}): boolean {
  if (options.resultStatus === "PUBLISHED") {
    return false;
  }
  return options.finalFormStatus === "SUBMITTED";
}

export type ParticipationActionState = {
  actionBucket: ActionBucket;
  nextAction: NextAction;
  waitingOn: WaitingOn | null;
  overdue: boolean;
  workspaceTab: AssignmentWorkspaceTab;
  hintFa: string;
  ctaLabel: string;
};

export function assignmentRequiresExternalSubmitter(
  assignment: Pick<
    EvaluationParticipationAssignment,
    "evaluatorExternalContactId" | "evaluatorEmployeeId"
  >,
): boolean {
  return (
    Boolean(assignment.evaluatorExternalContactId) &&
    !assignment.evaluatorEmployeeId
  );
}

export function isParticipationTerminalStatus(status: string | undefined) {
  return (
    status === "CLOSED" || status === "COMPLETED" || status === "CANCELLED"
  );
}

function resolveOverdue(assignment: ParticipationPolicyAssignment): boolean {
  if (
    isParticipationTerminalStatus(assignment.status) ||
    assignment.status === "PENDING"
  ) {
    return false;
  }
  return Boolean(assignment.phaseOverdue);
}

type FinalizePartial = Pick<
  ParticipationActionState,
  "actionBucket" | "nextAction" | "waitingOn"
> & {
  hintFaOverride?: string;
};

function draftGoalCount(assignment: ParticipationPolicyAssignment) {
  return assignment.goalCounts?.DRAFT ?? 0;
}

function resolveAssignmentPendingState(
  assignment: ParticipationPolicyAssignment,
  lens: ParticipationPolicyLens,
): ParticipationActionState {
  return finalizeState(assignment, lens, {
    actionBucket: "WAITING",
    nextAction: "WAITING",
    waitingOn: "SYSTEM",
    hintFaOverride: "در انتظار شروع تخصیص ارزیابی",
  });
}

function resolveDuringContinueState(
  assignment: ParticipationPolicyAssignment,
  lens: ParticipationPolicyLens,
): ParticipationActionState {
  return finalizeState(assignment, lens, {
    actionBucket: "WAITING",
    nextAction: "NONE",
    waitingOn: "SYSTEM",
    hintFaOverride: "ادامه فرآیند در مرحله حین دوره",
  });
}

function resolveEvaluatorGoalProposalState(
  assignment: ParticipationPolicyAssignment,
): ParticipationActionState | null {
  const initialEditable = isInitialPhaseEditable(assignment);
  const locked = goalsAreLocked(assignment);
  const pending = goalsPendingApproval(assignment);
  const triParty = triPartyGoalsWorkflowSupported(assignment);
  if (!triParty || !initialEditable || locked || pending) {
    return null;
  }

  const draftCount = draftGoalCount(assignment);
  const hasAi = Boolean(assignment.hasAiSuggestion);

  if (hasAi && draftCount > 0) {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "PROPOSE_GOALS",
      waitingOn: null,
      hintFaOverride: "پیش‌نویس اهداف آماده است؛ ارسال برای توافق",
    });
  }
  if (!hasAi && draftCount === 0) {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "PROPOSE_GOALS",
      waitingOn: null,
      hintFaOverride: "شروع پیشنهاد AI و تنظیم اهداف عملکردی",
    });
  }
  if (!hasAi && draftCount > 0) {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "PROPOSE_GOALS",
      waitingOn: null,
      hintFaOverride:
        "پیش‌نویس بدون پیشنهاد AI — ثبت پیشنهاد AI پیش از ارسال الزامی است",
    });
  }
  return finalizeState(assignment, "evaluator", {
    actionBucket: "ACTION_REQUIRED",
    nextAction: "PROPOSE_GOALS",
    waitingOn: null,
    hintFaOverride: "پیشنهاد AI ثبت شده؛ تنظیم یا افزودن پیش‌نویس اهداف",
  });
}

function hasInternalEvaluator(
  assignment: Pick<EvaluationParticipationAssignment, "evaluatorEmployeeId">,
) {
  return Boolean(assignment.evaluatorEmployeeId);
}

function triPartyGoalsWorkflowSupported(
  assignment: Pick<
    EvaluationParticipationAssignment,
    "relationship" | "evaluatorEmployeeId"
  >,
) {
  return (
    hasInternalEvaluator(assignment) &&
    assignment.relationship !== "EXTERNAL_CUSTOMER"
  );
}

function goalsAreLocked(assignment: ParticipationPolicyAssignment) {
  return (
    assignment.goalsWorkflowStatus === "LOCKED" ||
    Boolean(assignment.goalsLockedAt)
  );
}

function goalsPendingApproval(assignment: ParticipationPolicyAssignment) {
  return (
    Boolean(assignment.goalsSubmittedForAgreementAt) ||
    assignment.goalsWorkflowStatus === "PENDING_APPROVAL"
  );
}

function selfStatus(
  assignment: ParticipationPolicyAssignment,
): SelfAssessmentDisplayStatus {
  return assignment.selfAssessmentDisplayStatus ?? "NOT_STARTED";
}

function canEvaluatorReviewSelfAssessment(
  assignment: ParticipationPolicyAssignment,
) {
  const self = selfStatus(assignment);
  return (
    assignment.status === "ACTIVE" &&
    (self === "SUBMITTED" || self === "ANALYZED")
  );
}

function workspaceTabForNextAction(
  assignment: ParticipationPolicyAssignment,
  nextAction: NextAction,
): AssignmentWorkspaceTab {
  if (
    nextAction === "REQUEST_DEVELOPMENT_PLAN" ||
    nextAction === "REQUEST_DEVELOPMENT_ACTIONS" ||
    nextAction === "CONTINUE_DEVELOPMENT_PLAN" ||
    nextAction === "UPDATE_DEVELOPMENT_PROGRESS" ||
    nextAction === "VIEW_DEVELOPMENT_PLAN"
  ) {
    return "END";
  }
  if (nextAction === "VIEW_RESULT" || nextAction === "COMPLETE_FINAL_EVALUATION") {
    return "END";
  }
  if (
    nextAction === "PROPOSE_GOALS" ||
    nextAction === "APPROVE_GOALS" ||
    nextAction === "COMPLETE_SELF_ASSESSMENT" ||
    nextAction === "REVIEW_SELF_ASSESSMENT"
  ) {
    return "INITIAL";
  }
  if (assignment.status === "CLOSED" || assignment.status === "CANCELLED") {
    return defaultTabForPhase(
      assignment.failedPhase ?? assignment.currentPhase,
    );
  }
  if (
    (assignment.status === "COMPLETED" &&
      assignment.participationRole === "EVALUATEE") ||
    (nextAction === "NONE" &&
      assignment.status === "COMPLETED" &&
      assignment.participationRole === "EVALUATEE")
  ) {
    return "END";
  }
  return defaultTabForPhase(assignment.currentPhase);
}

function waitingCtaLabel(
  assignment: ParticipationPolicyAssignment,
  waitingOn: WaitingOn | null,
  enrichment: ParticipationPolicyEnrichment,
): string {
  if (assignment.status === "PENDING") {
    return "در انتظار شروع تخصیص";
  }
  if (
    assignment.currentPhase === "INITIAL" &&
    resolveOverdue(assignment)
  ) {
    return "مشاهدهٔ جزئیات";
  }
  if (
    assignment.currentPhase === "FINAL" &&
    enrichment.finalFormStatus === "SUBMITTED" &&
    waitingOn === "SYSTEM"
  ) {
    return "در انتظار تحلیل و انتشار نتیجه";
  }
  if (assignment.currentPhase === "DURING") {
    return "ادامه: حین دوره";
  }
  switch (waitingOn) {
    case "EVALUATOR":
      return "در انتظار اقدام ارزیاب";
    case "EVALUATEE":
      return "در انتظار اقدام ارزیابی‌شونده";
    case "COMPANY_ADMIN":
      return "در انتظار تأیید مدیر شرکت";
    case "SYSTEM":
      return "در انتظار پردازش سیستم";
    default:
      return "مشاهدهٔ تخصیص";
  }
}

function ctaLabelForState(
  assignment: ParticipationPolicyAssignment,
  lens: ParticipationPolicyLens,
  nextAction: NextAction,
  waitingOn: WaitingOn | null,
  enrichment: ParticipationPolicyEnrichment,
): string {
  if (assignment.status === "CLOSED" || assignment.status === "CANCELLED") {
    return "مشاهدهٔ سابقه";
  }
  const devPlanCta =
    nextAction === "REQUEST_DEVELOPMENT_PLAN" ||
    nextAction === "REQUEST_DEVELOPMENT_ACTIONS" ||
    nextAction === "CONTINUE_DEVELOPMENT_PLAN" ||
    nextAction === "UPDATE_DEVELOPMENT_PROGRESS" ||
    nextAction === "VIEW_DEVELOPMENT_PLAN";
  if (
    assignment.status === "COMPLETED" &&
    nextAction !== "VIEW_RESULT" &&
    !devPlanCta
  ) {
    return "مشاهدهٔ سابقه";
  }
  switch (nextAction) {
    case "PROPOSE_GOALS":
      return "ادامه: پیشنهاد و ارسال اهداف";
    case "APPROVE_GOALS":
      return lens === "admin"
        ? "بازبینی و تأیید اهداف"
        : "ادامه: تأیید اهداف";
    case "COMPLETE_SELF_ASSESSMENT":
      return "ادامه: خودارزیابی";
    case "REVIEW_SELF_ASSESSMENT":
      return "ادامه: بررسی خودارزیابی";
    case "COMPLETE_FINAL_EVALUATION":
      return "تکمیل ارزیابی پایانی";
    case "VIEW_RESULT":
      return isParticipationResultPublished(enrichment)
        ? "مشاهدهٔ نتیجه"
        : assignment.status === "COMPLETED"
          ? "مشاهدهٔ سابقه"
          : waitingCtaLabel(assignment, waitingOn, enrichment);
    case "REQUEST_DEVELOPMENT_PLAN":
      return "درخواست برنامه پیشنهادی";
    case "REQUEST_DEVELOPMENT_ACTIONS":
      return "درخواست تولید اقدامات";
    case "CONTINUE_DEVELOPMENT_PLAN":
      return "ادامه برنامه توسعه";
    case "UPDATE_DEVELOPMENT_PROGRESS":
      return "به‌روزرسانی پیشرفت";
    case "VIEW_DEVELOPMENT_PLAN":
      return "مشاهده پیشرفت برنامه توسعه";
    case "NONE":
    case "WAITING":
    default:
      return waitingCtaLabel(assignment, waitingOn, enrichment);
  }
}

function waitingHint(waitingOn: WaitingOn | null): string {
  switch (waitingOn) {
    case "EVALUATOR":
      return "در انتظار اقدام ارزیاب";
    case "EVALUATEE":
      return "در انتظار اقدام ارزیابی‌شونده";
    case "COMPANY_ADMIN":
      return "در انتظار تأیید مدیر شرکت";
    case "SYSTEM":
      return "مهلت گذشته یا در انتظار پردازش سیستم";
    default:
      return "در انتظار ادامهٔ فرآیند";
  }
}

function actionHint(nextAction: NextAction): string {
  switch (nextAction) {
    case "PROPOSE_GOALS":
      return "پیشنهاد و ارسال اهداف برای توافق";
    case "APPROVE_GOALS":
      return "توافق اهداف در انتظار تأیید شما";
    case "COMPLETE_SELF_ASSESSMENT":
      return "خودارزیابی در انتظار تکمیل";
    case "REVIEW_SELF_ASSESSMENT":
      return "بررسی خودارزیابی ارسال‌شده (تب آغاز دوره)";
    case "COMPLETE_FINAL_EVALUATION":
      return "تکمیل فرم ارزیابی پایانی";
    case "VIEW_RESULT":
      return "نتیجه منتشرشده آماده مشاهده است";
    case "REQUEST_DEVELOPMENT_PLAN":
      return "برنامه پیشنهادی (پیش‌نویس) را درخواست کنید";
    case "REQUEST_DEVELOPMENT_ACTIONS":
      return "پس از مطالعه پیش‌نویس، تولید اقدامات را درخواست کنید";
    case "CONTINUE_DEVELOPMENT_PLAN":
      return "برنامه توسعه در انتظار تکمیل شماست";
    case "UPDATE_DEVELOPMENT_PROGRESS":
      return "ثبت پیشرفت اقدامات برنامه توسعه";
    case "VIEW_DEVELOPMENT_PLAN":
      return "برنامه توسعه فردی ارزیابی‌شونده";
    default:
      return "ادامه فرآیند ارزیابی";
  }
}

function finalizeState(
  assignment: ParticipationPolicyAssignment,
  lens: ParticipationPolicyLens,
  partial: FinalizePartial,
  enrichment: ParticipationPolicyEnrichment = {},
): ParticipationActionState {
  const overdue = resolveOverdue(assignment);
  const workspaceTab = workspaceTabForNextAction(
    assignment,
    partial.nextAction,
  );
  const merged = mergeParticipationPolicyEnrichment(assignment, enrichment);
  const hintFa =
    partial.hintFaOverride ??
    (partial.actionBucket === "WAITING"
      ? waitingHint(partial.waitingOn)
      : partial.actionBucket === "CLOSED"
        ? "این تخصیص بسته شده است"
        : partial.actionBucket === "COMPLETED"
          ? "این تخصیص به پایان رسیده است"
          : actionHint(partial.nextAction));
  let hint = hintFa;
  if (
    overdue &&
    partial.actionBucket !== "CLOSED" &&
    partial.actionBucket !== "COMPLETED"
  ) {
    hint = `${hint} · مهلت مرحله گذشته است`;
  }
  const ctaLabel = ctaLabelForState(
    assignment,
    lens,
    partial.nextAction,
    partial.waitingOn,
    merged,
  );
  return {
    ...partial,
    overdue,
    workspaceTab,
    hintFa: hint,
    ctaLabel,
  };
}

function resolveClosedOrCompleted(
  assignment: ParticipationPolicyAssignment,
  lens: ParticipationPolicyLens,
  enrichment: ParticipationPolicyEnrichment,
): ParticipationActionState | null {
  if (assignment.status === "CLOSED" || assignment.status === "CANCELLED") {
    return finalizeState(assignment, lens, {
      actionBucket: "CLOSED",
      nextAction: "NONE",
      waitingOn: null,
    });
  }
  if (assignment.status === "COMPLETED") {
    const published = isParticipationResultPublished(enrichment);
    if (lens === "evaluatee" && published) {
      const devPlan = resolveEvaluateeDevelopmentPlanParticipation(
        assignment,
        enrichment,
      );
      if (
        devPlan &&
        (devPlan.nextAction === "REQUEST_DEVELOPMENT_PLAN" ||
          devPlan.nextAction === "REQUEST_DEVELOPMENT_ACTIONS" ||
          devPlan.nextAction === "CONTINUE_DEVELOPMENT_PLAN" ||
          devPlan.nextAction === "UPDATE_DEVELOPMENT_PROGRESS" ||
          devPlan.actionBucket === "WAITING")
      ) {
        return finalizeState(assignment, lens, devPlan, enrichment);
      }
      return finalizeState(
        assignment,
        lens,
        {
          actionBucket: "ACTION_REQUIRED",
          nextAction: "VIEW_RESULT",
          waitingOn: null,
        },
        enrichment,
      );
    }
    if (lens === "evaluator" && published) {
      const devPlan = resolveEvaluatorDevelopmentPlanParticipation(
        assignment,
        enrichment,
      );
      if (devPlan) {
        return finalizeState(assignment, lens, devPlan, enrichment);
      }
    }
    return finalizeState(
      assignment,
      lens,
      {
        actionBucket: "COMPLETED",
        nextAction: "NONE",
        waitingOn: null,
      },
      enrichment,
    );
  }
  return null;
}

/**
 * D7: Admin cartable queue requires evaluatorGoalsApprovedAt (see
 * evaluation-participation-admin-approvals.service.js). Backend
 * approveGoalsAsCompanyAdmin does not enforce the same order; queue is
 * intentionally stricter and aligned with admin reminder emails.
 */
function resolveAdminAction(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment,
): ParticipationActionState {
  const closed = resolveClosedOrCompleted(assignment, "admin", enrichment);
  if (closed) {
    return closed;
  }

  if (!isInitialPhaseEditable(assignment)) {
    return finalizeState(assignment, "admin", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: resolveOverdue(assignment) ? "SYSTEM" : "SYSTEM",
    });
  }

  if (
    goalsPendingApproval(assignment) &&
    !goalsAreLocked(assignment) &&
    !assignment.companyAdminGoalsApprovedAt &&
    assignment.goalsWorkflowStatus === "PENDING_APPROVAL" &&
    assignment.evaluatorGoalsApprovedAt
  ) {
    return finalizeState(assignment, "admin", {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "APPROVE_GOALS",
      waitingOn: null,
    });
  }

  return finalizeState(assignment, "admin", {
    actionBucket: "WAITING",
    nextAction: "NONE",
    waitingOn: null,
  });
}

function resolveEvaluateeAction(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment,
): ParticipationActionState {
  if (assignment.status === "PENDING") {
    return resolveAssignmentPendingState(assignment, "evaluatee");
  }

  const closed = resolveClosedOrCompleted(assignment, "evaluatee", enrichment);
  if (closed) {
    return closed;
  }

  if (assignment.relationship === "EXTERNAL_CUSTOMER") {
    return finalizeState(assignment, "evaluatee", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATOR",
      hintFaOverride:
        "ارزیابی توسط مخاطب خارجی انجام می‌شود؛ جریان اهداف این فاز متفاوت است",
    });
  }

  if (!isInitialPhaseEditable(assignment) && assignment.currentPhase === "INITIAL") {
    return finalizeState(assignment, "evaluatee", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "SYSTEM",
    });
  }

  if (assignment.status === "ACTIVE" && assignment.currentPhase === "FINAL") {
    return resolveEvaluateeFinalPhaseState(assignment, enrichment);
  }

  const submitted = Boolean(assignment.goalsSubmittedForAgreementAt);
  const locked = goalsAreLocked(assignment);
  const self = selfStatus(assignment);

  if (
    assignment.goalsWorkflowStatus === "REJECTED_BY_EVALUATEE" ||
    assignment.evaluateeGoalsRejectedAt
  ) {
    return finalizeState(assignment, "evaluatee", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATOR",
    });
  }

  if (!submitted && !goalsPendingApproval(assignment)) {
    return finalizeState(assignment, "evaluatee", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATOR",
    });
  }

  if (goalsPendingApproval(assignment) && !locked) {
    if (!assignment.evaluatorGoalsApprovedAt) {
      return finalizeState(assignment, "evaluatee", {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "EVALUATOR",
      });
    }
    if (!assignment.companyAdminGoalsApprovedAt) {
      return finalizeState(assignment, "evaluatee", {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "COMPANY_ADMIN",
      });
    }
    if (!assignment.evaluateeGoalsApprovedAt) {
      return finalizeState(assignment, "evaluatee", {
        actionBucket: "ACTION_REQUIRED",
        nextAction: "APPROVE_GOALS",
        waitingOn: null,
      });
    }
  }

  if (locked && (self === "NOT_STARTED" || self === "DRAFT")) {
    return finalizeState(assignment, "evaluatee", {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "COMPLETE_SELF_ASSESSMENT",
      waitingOn: null,
    });
  }

  if (self === "SUBMITTED" || self === "ANALYZED") {
    return finalizeState(
      assignment,
      "evaluatee",
      {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "EVALUATOR",
      },
      enrichment,
    );
  }

  if (
    isParticipationResultPublished(enrichment) &&
    assignment.status === "ACTIVE"
  ) {
    return finalizeState(
      assignment,
      "evaluatee",
      {
        actionBucket: "ACTION_REQUIRED",
        nextAction: "VIEW_RESULT",
        waitingOn: null,
      },
      enrichment,
    );
  }

  if (
    assignment.status === "ACTIVE" &&
    assignment.currentPhase === "DURING"
  ) {
    return resolveDuringContinueState(assignment, "evaluatee");
  }

  return finalizeState(
    assignment,
    "evaluatee",
    {
      actionBucket: "WAITING",
      nextAction: "NONE",
      waitingOn: "SYSTEM",
    },
    enrichment,
  );
}

function resolveEvaluateeFinalPhaseState(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment,
): ParticipationActionState {
  const submitter = getFinalFormSubmitterRole(assignment);
  if (submitter === "EVALUATEE" && enrichment.finalFormStatus != null) {
    if (enrichment.finalFormStatus !== "SUBMITTED") {
      return finalizeState(
        assignment,
        "evaluatee",
        {
          actionBucket: "ACTION_REQUIRED",
          nextAction: "COMPLETE_FINAL_EVALUATION",
          waitingOn: null,
        },
        enrichment,
      );
    }
    return finalizeState(
      assignment,
      "evaluatee",
      {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "SYSTEM",
        hintFaOverride: "در انتظار تحلیل و انتشار نتیجه",
      },
      enrichment,
    );
  }

  if (submitter === "EVALUATEE" && enrichment.finalFormStatus == null) {
    return finalizeState(
      assignment,
      "evaluatee",
      {
        actionBucket: "WAITING",
        nextAction: "NONE",
        waitingOn: "EVALUATEE",
      },
      enrichment,
    );
  }

  if (isParticipationResultPublished(enrichment)) {
    return finalizeState(
      assignment,
      "evaluatee",
      {
        actionBucket: "ACTION_REQUIRED",
        nextAction: "VIEW_RESULT",
        waitingOn: null,
      },
      enrichment,
    );
  }

  if (enrichment.finalFormStatus === "SUBMITTED") {
    return finalizeState(
      assignment,
      "evaluatee",
      {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "SYSTEM",
        hintFaOverride: "در انتظار تحلیل و انتشار نتیجه",
      },
      enrichment,
    );
  }

  return finalizeState(
    assignment,
    "evaluatee",
    {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: submitter,
    },
    enrichment,
  );
}

function resolveEvaluatorAction(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment,
): ParticipationActionState {
  if (assignment.status === "PENDING") {
    return resolveAssignmentPendingState(assignment, "evaluator");
  }

  const closed = resolveClosedOrCompleted(assignment, "evaluator", enrichment);
  if (closed) {
    return closed;
  }

  if (assignment.relationship === "EXTERNAL_CUSTOMER") {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATOR",
      hintFaOverride:
        "جریان هدف‌گذاری پشتیبانی نمی‌شود؛ منتظر تکمیل توسط مخاطب خارجی",
    });
  }

  if (assignmentRequiresExternalSubmitter(assignment)) {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATOR",
    });
  }

  const goalProposal = resolveEvaluatorGoalProposalState(assignment);
  if (goalProposal) {
    return goalProposal;
  }

  const initialEditable = isInitialPhaseEditable(assignment);
  const locked = goalsAreLocked(assignment);
  const pending = goalsPendingApproval(assignment);

  if (initialEditable && pending && !locked) {
    if (!assignment.evaluatorGoalsApprovedAt) {
      return finalizeState(assignment, "evaluator", {
        actionBucket: "ACTION_REQUIRED",
        nextAction: "APPROVE_GOALS",
        waitingOn: null,
      });
    }
    if (!assignment.companyAdminGoalsApprovedAt) {
      return finalizeState(assignment, "evaluator", {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "COMPANY_ADMIN",
      });
    }
    if (!assignment.evaluateeGoalsApprovedAt) {
      return finalizeState(assignment, "evaluator", {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "EVALUATEE",
      });
    }
  }

  if (assignment.status === "ACTIVE" && assignment.currentPhase === "FINAL") {
    return resolveEvaluatorFinalPhaseState(assignment, enrichment);
  }

  if (canEvaluatorReviewSelfAssessment(assignment)) {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "REVIEW_SELF_ASSESSMENT",
      waitingOn: null,
    });
  }

  if (!initialEditable && assignment.currentPhase === "INITIAL") {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "SYSTEM",
    });
  }

  if (
    assignment.status === "ACTIVE" &&
    assignment.currentPhase === "DURING"
  ) {
    return resolveDuringContinueState(assignment, "evaluator");
  }

  return finalizeState(assignment, "evaluator", {
    actionBucket: "WAITING",
    nextAction: "NONE",
    waitingOn: null,
  });
}

function resolveEvaluatorFinalPhaseState(
  assignment: ParticipationPolicyAssignment,
  enrichment: ParticipationPolicyEnrichment,
): ParticipationActionState {
  const submitter = getFinalFormSubmitterRole(assignment);
  if (submitter === "EVALUATOR" && enrichment.finalFormStatus != null) {
    if (enrichment.finalFormStatus !== "SUBMITTED") {
      return finalizeState(
        assignment,
        "evaluator",
        {
          actionBucket: "ACTION_REQUIRED",
          nextAction: "COMPLETE_FINAL_EVALUATION",
          waitingOn: null,
        },
        enrichment,
      );
    }
    return finalizeState(
      assignment,
      "evaluator",
      {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "SYSTEM",
        hintFaOverride: "در انتظار تحلیل و انتشار نتیجه",
      },
      enrichment,
    );
  }

  if (submitter === "EVALUATOR" && enrichment.finalFormStatus == null) {
    return finalizeState(
      assignment,
      "evaluator",
      {
        actionBucket: "WAITING",
        nextAction: "NONE",
        waitingOn: "EVALUATOR",
      },
      enrichment,
    );
  }

  if (enrichment.finalFormStatus === "SUBMITTED") {
    return finalizeState(
      assignment,
      "evaluator",
      {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "SYSTEM",
        hintFaOverride: "در انتظار تحلیل و انتشار نتیجه",
      },
      enrichment,
    );
  }

  return finalizeState(
    assignment,
    "evaluator",
    {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATEE",
    },
    enrichment,
  );
}

export function resolveParticipationAction(
  assignment: ParticipationPolicyAssignment,
  lens: ParticipationPolicyLens,
  enrichment: ParticipationPolicyEnrichment = {},
): ParticipationActionState {
  const merged = mergeParticipationPolicyEnrichment(assignment, enrichment);
  const policyAssignment: ParticipationPolicyAssignment = {
    ...assignment,
    finalFormStatus: merged.finalFormStatus ?? assignment.finalFormStatus,
    resultPublishedAt: merged.resultPublishedAt ?? assignment.resultPublishedAt,
    resultStatus: merged.resultStatus ?? assignment.resultStatus,
    developmentPlanStatus:
      merged.developmentPlanStatus ?? assignment.developmentPlanStatus,
    developmentPlanHasOpenProgress:
      merged.developmentPlanHasOpenProgress ??
      assignment.developmentPlanHasOpenProgress,
    developmentPlanActionsRequested:
      merged.developmentPlanActionsRequested ??
      assignment.developmentPlanActionsRequested,
  };
  switch (lens) {
    case "admin":
      return resolveAdminAction(policyAssignment, merged);
    case "evaluator":
      return resolveEvaluatorAction(policyAssignment, merged);
    case "evaluatee":
    default:
      return resolveEvaluateeAction(policyAssignment, merged);
  }
}

export function participationLensFromRole(
  participationRole: EvaluationParticipationAssignment["participationRole"],
): ParticipationPolicyLens | null {
  if (participationRole === "EVALUATEE") {
    return "evaluatee";
  }
  if (participationRole === "EVALUATOR") {
    return "evaluator";
  }
  return null;
}

export function splitActiveParticipationByBucket(
  assignments: ParticipationPolicyAssignment[],
  lens: ParticipationPolicyLens,
) {
  const actionRequired: ParticipationPolicyAssignment[] = [];
  const waiting: ParticipationPolicyAssignment[] = [];

  for (const assignment of assignments) {
    if (
      assignment.status === "CLOSED" ||
      assignment.status === "CANCELLED"
    ) {
      continue;
    }
    const state = resolveParticipationAction(assignment, lens);
    if (state.actionBucket === "ACTION_REQUIRED") {
      actionRequired.push(assignment);
    } else if (state.actionBucket === "WAITING") {
      waiting.push(assignment);
    }
  }

  return { actionRequired, waiting };
}

export function isAdminGoalsApprovalPending(
  assignment: ParticipationGoalsFields & {
    status?: string;
    currentPhase?: string | null;
    phaseOverdue?: boolean;
    phaseTimeline?: EvaluationParticipationAssignment["phaseTimeline"];
  },
): boolean {
  if (isParticipationTerminalStatus(assignment.status)) {
    return false;
  }
  const asParticipation = assignment as ParticipationPolicyAssignment;
  const state = resolveParticipationAction(asParticipation, "admin");
  return (
    state.actionBucket === "ACTION_REQUIRED" &&
    state.nextAction === "APPROVE_GOALS"
  );
}

/**
 * Audit reference scenarios (workbench-shaped data; no finalForm/result unless noted).
 * | # | Lens | Conditions | Bucket | nextAction | waitingOn |
 * |---|------|------------|--------|------------|-----------|
 * | 1 | evaluatee | !submitted | WAITING | WAITING | EVALUATOR |
 * | 2 | evaluatee | pending, !evaluatorOk | WAITING | WAITING | EVALUATOR |
 * | 3 | evaluatee | pending, evaluatorOk, !adminOk | WAITING | WAITING | COMPANY_ADMIN |
 * | 4 | evaluatee | pending, eval+admin ok, !evaluateeOk | ACTION_REQUIRED | APPROVE_GOALS | — |
 * | 5 | evaluatee | locked, self NOT_STARTED/DRAFT | ACTION_REQUIRED | COMPLETE_SELF_ASSESSMENT | — |
 * | 6 | evaluatee | self SUBMITTED/ANALYZED | WAITING | WAITING | EVALUATOR |
 * | 7 | evaluatee | COMPLETED + resultPublishedAt | ACTION_REQUIRED | VIEW_RESULT | — |
 * | 8 | evaluatee | COMPLETED, no publish data | COMPLETED | NONE | — |
 * | 9 | evaluator | tri-party, INITIAL editable, !pending | ACTION_REQUIRED | PROPOSE_GOALS | — |
 * | 10 | evaluator | pending, !evaluatorOk | ACTION_REQUIRED | APPROVE_GOALS | — |
 * | 11 | evaluator | pending, evaluatorOk, !adminOk | WAITING | WAITING | COMPANY_ADMIN |
 * | 12 | evaluator | pending, eval+admin ok, !evaluateeOk | WAITING | WAITING | EVALUATEE |
 * | 13 | evaluator | ACTIVE, self SUBMITTED | ACTION_REQUIRED | REVIEW_SELF_ASSESSMENT | — |
 * | 14 | evaluator | FINAL, submitter EVALUATOR, finalForm DRAFT | ACTION_REQUIRED | COMPLETE_FINAL_EVALUATION | — |
 * | 15 | evaluator | FINAL, submitter EVALUATOR, no finalForm data | WAITING | NONE | EVALUATOR |
 * | 16 | evaluator | external submitter assignment | WAITING | WAITING | EVALUATOR |
 * | 17 | admin | PENDING_APPROVAL, !adminOk, INITIAL editable | ACTION_REQUIRED | APPROVE_GOALS | — |
 * | 18 | any | CLOSED/CANCELLED | CLOSED | NONE | — |
 * | 19 | any | INITIAL expired (not editable) | WAITING | WAITING | SYSTEM |
 */