import type { AssignmentWorkspaceTab } from "../evaluationAssignmentWorkspace";
import { defaultTabForPhase } from "../evaluationAssignmentWorkspace";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import type { ParticipationActionState } from "../../../evaluation/participationActionPolicy";
import {
  participationLensFromRole,
  resolveParticipationAction,
} from "../../../evaluation/participationActionPolicy";
import type { ParticipationCartableView } from "./participationViewPersistence";

export function participationAssignmentTab(
  assignment: EvaluationParticipationAssignment,
): AssignmentWorkspaceTab {
  if (
    assignment.status === "COMPLETED" &&
    assignment.participationRole === "EVALUATEE"
  ) {
    return "END";
  }
  if (assignment.status === "CLOSED") {
    return defaultTabForPhase(assignment.failedPhase ?? assignment.currentPhase);
  }
  return defaultTabForPhase(assignment.currentPhase);
}

export function participationAssignmentCta(
  assignment: EvaluationParticipationAssignment,
  _tab?: AssignmentWorkspaceTab,
): string {
  const lens = participationLensFromRole(assignment.participationRole);
  if (lens) {
    return resolveParticipationAction(assignment, lens).ctaLabel;
  }
  if (
    assignment.status === "CLOSED" ||
    assignment.status === "CANCELLED" ||
    assignment.status === "COMPLETED"
  ) {
    return "مشاهدهٔ سابقه";
  }
  return "مشاهدهٔ تخصیص";
}

/** Display-only CTA; navigation still uses policy `workspaceTab`. */
export function participationDisplayCtaForRow(
  assignment: EvaluationParticipationAssignment,
  actionState?: ParticipationActionState,
): string {
  const actionBucketAtStart = actionState?.actionBucket;
  if (
    assignment.status === "CLOSED" ||
    assignment.status === "CANCELLED" ||
    assignment.status === "COMPLETED"
  ) {
    return "مشاهده جزئیات";
  }
  if (actionState?.actionBucket === "WAITING") {
    return "مشاهده وضعیت";
  }
  if (actionState) {
    switch (actionState.nextAction) {
      case "VIEW_RESULT":
        return "مشاهده نتیجه";
      case "COMPLETE_SELF_ASSESSMENT":
        return "تکمیل خودارزیابی";
      case "COMPLETE_FINAL_EVALUATION":
        return "تکمیل ارزیابی";
      case "PROPOSE_GOALS":
      case "APPROVE_GOALS":
        return "تکمیل فرم";
      case "REVIEW_SELF_ASSESSMENT":
        return "بررسی خودارزیابی";
      case "REQUEST_DEVELOPMENT_PLAN":
        return "درخواست برنامه پیشنهادی";
      case "REQUEST_DEVELOPMENT_ACTIONS":
        return "درخواست تولید اقدامات";
      case "CONTINUE_DEVELOPMENT_PLAN":
        return "ادامه برنامه توسعه";
      case "UPDATE_DEVELOPMENT_PROGRESS":
        return "به‌روزرسانی پیشرفت";
      case "VIEW_DEVELOPMENT_PLAN":
        return "مشاهده پیشرفت برنامه";
      default:
        break;
    }
    if (actionState.actionBucket === "ACTION_REQUIRED") {
      return "ادامه ارزیابی";
    }
  }
  const { cta } = participationWorkspaceLinkFromState(assignment, actionState);
  const hint = actionState?.hintFa?.trim();
  if (hint && cta.trim() === hint) {
    return actionBucketAtStart === "WAITING"
      ? "مشاهده وضعیت"
      : "ادامه ارزیابی";
  }
  if (cta.length > 28) {
    return actionBucketAtStart === "WAITING"
      ? "مشاهده وضعیت"
      : "ادامه ارزیابی";
  }
  return cta;
}

/** @deprecated Use participationDisplayCtaForRow */
export function participationCompactCtaForRow(
  assignment: EvaluationParticipationAssignment,
  actionState?: ParticipationActionState,
): string {
  return participationDisplayCtaForRow(assignment, actionState);
}

export function participationWorkspaceLinkFromState(
  assignment: EvaluationParticipationAssignment,
  actionState?: ParticipationActionState,
): { tab: AssignmentWorkspaceTab; cta: string } {
  if (actionState) {
    return {
      tab: actionState.workspaceTab,
      cta: actionState.ctaLabel,
    };
  }
  const lens = participationLensFromRole(assignment.participationRole);
  if (lens) {
    const resolved = resolveParticipationAction(assignment, lens);
    return {
      tab: resolved.workspaceTab,
      cta: resolved.ctaLabel,
    };
  }
  return {
    tab: participationAssignmentTab(assignment),
    cta: participationAssignmentCta(assignment),
  };
}

export function participationAssignmentWorkspaceHref(
  assignmentId: string,
  tab: AssignmentWorkspaceTab,
  options?: {
    cartableView?: ParticipationCartableView;
  },
): string {
  const params = new URLSearchParams();
  params.set("tab", tab);
  params.set("from", "participation");
  if (options?.cartableView && options.cartableView !== "evaluatee") {
    params.set("cartableView", options.cartableView);
  }
  return `/evaluation/assignments/${encodeURIComponent(assignmentId)}?${params.toString()}`;
}