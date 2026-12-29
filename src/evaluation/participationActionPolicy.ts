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
    return {
      actionBucket: "ACTION_REQUIRED",
      nextAction: "CONTINUE_DEVELOPMENT_PLAN",
      waitingOn: null,
      hintFaOverride:
        "پیش‌نویس را بخوانید؛ افق زمانی را انتخاب کنید و اقدامات را تولید کنید",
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

/** Kartable `resultPublishedAt` is evaluatee-only; `resultStatus` is set for both roles. */
export function isParticipationResultPublished(
  enrichment: ParticipationPolicyEnrichment,
): boolean {
  if (enrichment.resultStatus === "PUBLISHED") {
    return true;
  }
  if (enrichment.resultStatus === "DRAFT") {
    return false;
  }
  return Boolean(enrichment.resultPublishedAt);
}

function awaitingFinalAnalysisPublish(
  enrichment: ParticipationPolicyEnrichment,
): boolean {
  return (
    enrichment.finalFormStatus === "SUBMITTED" &&
    !isParticipationResultPublished(enrichment)
  );
}

/** پس از ارسال فرم نهایی تا قبل از انتشار: ارزیاب اقدام، ارزیابی‌شونده منتظر. */
function resolveAwaitingFinalAnalysisPublishState(
  assignment: ParticipationPolicyAssignment,
  lens: Exclude<ParticipationPolicyLens, "admin">,
  enrichment: ParticipationPolicyEnrichment,
): ParticipationActionState | null {
  if (!awaitingFinalAnalysisPublish(enrichment)) {
    return null;
  }
  if (lens === "evaluator") {
    return finalizeState(
      assignment,
      "evaluator",
      {
        actionBucket: "ACTION_REQUIRED",
        nextAction: "COMPLETE_FINAL_EVALUATION",
        waitingOn: null,
        hintFaOverride:
          "تحلیل یا انتشار نتیجه هنوز کامل نشده؛ از گفتگوی ارزیابی پایانی «تلاش مجدد» کنید",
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
      waitingOn: "EVALUATOR",
      hintFaOverride: "در انتظار تحلیل و انتشار نتیجه توسط ارزیاب",
    },
    enrichment,
  );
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
    waitingOn: null,
    hintFaOverride:
      "مرحله حین دوره — گفتگو با دستیار اختیاری است؛ ادامه در زمان مقرر",
  });
}

/** ارزیاب فقط «منتظر دیگران» تا خودارزیابی + تحلیل AI تمام شود (بررسی بعدی اختیاری). */
function resolveEvaluatorSelfAssessmentWatchState(
  assignment: ParticipationPolicyAssignment,
): ParticipationActionState | null {
  if (
    assignment.status !== "ACTIVE" ||
    assignment.currentPhase !== "INITIAL" ||
    !goalsAreLocked(assignment)
  ) {
    return null;
  }
  const self = selfStatus(assignment);
  if (self === "NOT_STARTED" || self === "DRAFT") {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATEE",
      hintFaOverride:
        "در انتظار تکمیل خودارزیابی توسط ارزیابی‌شونده (الزامی)",
    });
  }
  if (self === "SUBMITTED") {
    return finalizeState(assignment, "evaluator", {
      actionBucket: "WAITING",
      nextAction: "WAITING",
      waitingOn: "EVALUATEE",
      hintFaOverride: "در انتظار تحلیل خودارزیابی توسط هوش مصنوعی",
    });
  }
  return null;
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
      return enrichment.finalFormStatus === "SUBMITTED"
        ? "ادامه: تحلیل و انتشار نتیجه"
        : "تکمیل ارزیابی پایانی";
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
      return "در انتظار تأیید مدیر برای اهداف عملکردی";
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

/** منتظر «خود کاربر» = همان نقش باید در سطل نیازمند اقدام باشد، نه منتظر دیگران. */
function coerceSelfWaitingToActionRequired(
  assignment: ParticipationPolicyAssignment,
  lens: ParticipationPolicyLens,
  partial: FinalizePartial,
): FinalizePartial {
  if (partial.actionBucket !== "WAITING" || lens === "admin") {
    return partial;
  }
  const waitingOnSelf =
    (lens === "evaluator" && partial.waitingOn === "EVALUATOR") ||
    (lens === "evaluatee" && partial.waitingOn === "EVALUATEE");
  if (!waitingOnSelf) {
    return partial;
  }
  const finalPhaseAction =
    assignment.currentPhase === "FINAL"
      ? ("COMPLETE_FINAL_EVALUATION" as const)
      : partial.nextAction === "WAITING" || partial.nextAction === "NONE"
        ? ("PROPOSE_GOALS" as const)
        : partial.nextAction;
  return {
    actionBucket: "ACTION_REQUIRED",
    nextAction: finalPhaseAction,
    waitingOn: null,
    hintFaOverride: partial.hintFaOverride,
  };
}

function finalizeState(
  assignment: ParticipationPolicyAssignment,
  lens: ParticipationPolicyLens,
  partial: FinalizePartial,
  enrichment: ParticipationPolicyEnrichment = {},
): ParticipationActionState {
  const normalized = coerceSelfWaitingToActionRequired(
    assignment,
    lens,
    partial,
  );
  const overdue = resolveOverdue(assignment);
  const workspaceTab = workspaceTabForNextAction(
    assignment,
    normalized.nextAction,
  );
  const merged = mergeParticipationPolicyEnrichment(assignment, enrichment);
  const hintFa =
    normalized.hintFaOverride ??
    (normalized.actionBucket === "WAITING"
      ? waitingHint(normalized.waitingOn)
      : normalized.actionBucket === "CLOSED"
        ? "این تخصیص بسته شده است"
        : normalized.actionBucket === "COMPLETED"
          ? "این تخصیص به پایان رسیده است"
          : actionHint(normalized.nextAction));
  let hint = hintFa;
  if (
    overdue &&
    normalized.actionBucket !== "CLOSED" &&
    normalized.actionBucket !== "COMPLETED"
  ) {
    hint = `${hint} · مهلت مرحله گذشته است`;
  }
  const ctaLabel = ctaLabelForState(
    assignment,
    lens,
    normalized.nextAction,
    normalized.waitingOn,
    merged,
  );
  return {
    ...normalized,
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
      hintFaOverride:
        "در انتظار ایجاد و ارسال اهداف عملکردی توسط ارزیاب",
    });
  }

  if (goalsPendingApproval(assignment) && !locked) {
    if (!assignment.evaluatorGoalsApprovedAt) {
      return finalizeState(assignment, "evaluatee", {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "EVALUATOR",
        hintFaOverride:
          "در انتظار تأیید اهداف توسط ارزیاب",
      });
    }
    if (!assignment.companyAdminGoalsApprovedAt) {
      return finalizeState(assignment, "evaluatee", {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "COMPANY_ADMIN",
        hintFaOverride:
          "در انتظار تأیید مدیر برای اهداف عملکردی",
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
        hintFaOverride:
          "خودارزیابی انجام شد؛ گفتگوی آغاز دوره برای شما اختیاری است",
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
  const awaitingPublish = resolveAwaitingFinalAnalysisPublishState(
    assignment,
    "evaluatee",
    enrichment,
  );
  if (awaitingPublish) {
    return awaitingPublish;
  }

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
        hintFaOverride:
          "در انتظار تأیید مدیر برای اهداف عملکردی",
      });
    }
    if (!assignment.evaluateeGoalsApprovedAt) {
      return finalizeState(assignment, "evaluator", {
        actionBucket: "WAITING",
        nextAction: "WAITING",
        waitingOn: "EVALUATEE",
        hintFaOverride:
          "در انتظار تأیید اهداف توسط ارزیابی‌شونده",
      });
    }
  }

  const selfAssessmentWatch = resolveEvaluatorSelfAssessmentWatchState(
    assignment,
  );
  if (selfAssessmentWatch) {
    return selfAssessmentWatch;
  }

  if (assignment.status === "ACTIVE" && assignment.currentPhase === "FINAL") {
    return resolveEvaluatorFinalPhaseState(assignment, enrichment);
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
  const awaitingPublish = resolveAwaitingFinalAnalysisPublishState(
    assignment,
    "evaluator",
    enrichment,
  );
  if (awaitingPublish) {
    return awaitingPublish;
  }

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

  return {
    actionRequired: sortAssignmentsByRecencyDesc(actionRequired),
    waiting: sortAssignmentsByRecencyDesc(waiting),
  };
}

function sortAssignmentsByRecencyDesc(
  assignments: ParticipationPolicyAssignment[],
): ParticipationPolicyAssignment[] {
  return [...assignments].sort(
    (a, b) =>
      participationAssignmentRecencyMs(b) - participationAssignmentRecencyMs(a),
  );
}

function participationAssignmentRecencyMs(
  assignment: ParticipationPolicyAssignment,
): number {
  const row = assignment as ParticipationPolicyAssignment & {
    updatedAt?: string;
    createdAt?: string;
    closedAt?: string | null;
  };
  const updated = row.updatedAt ? Date.parse(row.updatedAt) : 0;
  const created = row.createdAt ? Date.parse(row.createdAt) : 0;
  const closed = row.closedAt ? Date.parse(row.closedAt) : 0;
  return updated || closed || created || 0;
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
 * «منتظر دیگران» — مرجع کسب‌وکار (فاز آغاز: چت اختیاری؛ خودارزیابی اجباری برای ارزیابی‌شونده).
 *
 * ارزیاب: تأیید مدیر (COMPANY_ADMIN) · تأیید ارزیابی‌شونده (EVALUATEE) · تکمیل/تحلیل خودارزیابی (EVALUATEE).
 * ارزیابی‌شونده: ایجاد/توافق اهداف (EVALUATOR) · تأیید مدیر (COMPANY_ADMIN) · تحلیل نهایی (EVALUATOR در FINAL).
 * حین دوره: هر دو طرف معمولاً بدون اقدام اجباری (چت اختیاری).
 *
 * Audit rows (workbench-shaped):
 * | # | Lens | Conditions | Bucket | waitingOn |
 * | 1–6 | evaluatee | goals/self (see resolveEvaluateeAction) | … |
 * | 11–12 | evaluator | goals pending admin/evaluatee | WAITING | COMPANY_ADMIN / EVALUATEE |
 * | 13 | evaluator | INITIAL locked, self NOT_STARTED/DRAFT/SUBMITTED | WAITING | EVALUATEE |
 * | 14+ | evaluator | FINAL analysis publish | ACTION_REQUIRED or evaluatee WAITING EVALUATOR |
 */