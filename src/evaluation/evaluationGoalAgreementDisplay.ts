import type { EvaluationGoalsAgreementStatus } from "./api";

/** Message when self-assessment / AI chat is gated on tri-party locked goals. */
export const TRI_PARTY_GOALS_GATE_MESSAGE =
  "پیش از خودارزیابی، تأیید سه‌طرفه و قفل اهداف عملکردی لازم است.";

export const TRI_PARTY_GOALS_GATE_CLOSED_MESSAGE =
  "این ارزیابی بدون توافق نهایی سه‌طرفهٔ اهداف بسته شده است؛ خودارزیابی یا گفتگوی دستیار برای این تخصیص شروع نشده یا کامل نشده است.";

export const TRI_PARTY_GOALS_GATE_EXPIRED_MESSAGE =
  "مهلت مرحله آغاز دوره به پایان رسیده و توافق سه‌طرفهٔ اهداف کامل نشده است؛ گفتگوی خودارزیابی فقط زمانی که اهداف قفل می‌شدند در دسترس بود.";

const workflowLabels: Record<
  NonNullable<EvaluationGoalsAgreementStatus["goalsWorkflowStatus"]>,
  string
> = {
  DRAFT: "پیش‌نویس",
  PENDING_APPROVAL: "در انتظار تأیید سه‌طرفه",
  LOCKED: "قفل‌شده",
  REJECTED_BY_EVALUATEE: "سوابق رد (غیرفعال)",
};

export function goalsWorkflowStatusLabel(
  status: EvaluationGoalsAgreementStatus["goalsWorkflowStatus"] | null | undefined,
): string | null {
  if (!status) {
    return null;
  }
  return workflowLabels[status] ?? status;
}

export const PERFORMANCE_GOALS_APPROVE_LABEL =
  "اهداف عملکردی مورد تأیید است";

export const EVALUATEE_GOALS_FINAL_APPROVE_LABEL =
  "تأیید نهایی اهداف عملکردی";

export const EVALUATEE_GOALS_APPROVE_ONLY_HINT =
  "به‌عنوان ارزیابی‌شونده فقط می‌توانید اهداف را پس از تأیید ارزیاب و مدیر شرکت تأیید نهایی کنید؛ ویرایش یا رد اهداف امکان‌پذیر نیست.";

export function goalApproveButtonLabel(
  role: "EVALUATOR" | "COMPANY_ADMIN" | "EVALUATEE",
): string {
  if (role === "EVALUATEE") {
    return EVALUATEE_GOALS_FINAL_APPROVE_LABEL;
  }
  return PERFORMANCE_GOALS_APPROVE_LABEL;
}

export function resolveOwnApprovalAt(
  agreement: EvaluationGoalsAgreementStatus | null | undefined,
  flags: {
    isEvaluator: boolean;
    isEvaluatee: boolean;
    isCompanyAdmin: boolean;
  },
): string | null {
  if (!agreement) {
    return null;
  }
  if (flags.isEvaluatee) {
    return agreement.evaluateeGoalsApprovedAt;
  }
  if (flags.isEvaluator) {
    return agreement.evaluatorGoalsApprovedAt;
  }
  if (flags.isCompanyAdmin) {
    return agreement.companyAdminGoalsApprovedAt ?? null;
  }
  return null;
}

export function resolveActiveApproveRole(flags: {
  canApproveAsEvaluator: boolean;
  canApproveAsAdmin: boolean;
  canApproveAsEvaluatee: boolean;
}): "EVALUATOR" | "COMPANY_ADMIN" | "EVALUATEE" | null {
  if (flags.canApproveAsAdmin) {
    return "COMPANY_ADMIN";
  }
  if (flags.canApproveAsEvaluator) {
    return "EVALUATOR";
  }
  if (flags.canApproveAsEvaluatee) {
    return "EVALUATEE";
  }
  return null;
}