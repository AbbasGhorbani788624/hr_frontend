import type { OrgStructureVersionMeta } from "./orgStructureVersionTypes";

export const WORKFLOW_STEPS = [
  { id: "draft", label: "پیش‌نویس" },
  { id: "approved", label: "تأییدشده" },
  { id: "published", label: "منتشرشده" },
  { id: "operational", label: "عملیاتی" },
] as const;

export type WorkflowStepId = (typeof WORKFLOW_STEPS)[number]["id"];

/** شاخص مرحله جاری در stepper (۰ = پیش‌نویس، ۳ = عملیاتی). */
export function workflowStepperActiveIndex(version: {
  status: string;
  isOperationalForCompany?: boolean;
}): number {
  if (version.isOperationalForCompany) {
    return 3;
  }
  switch (version.status) {
    case "PROPOSED":
      return 0;
    case "APPROVED":
      return 1;
    case "PUBLISHED":
    case "SUPERSEDED":
      return 2;
    default:
      return 2;
  }
}

export type PrimaryWorkflowAction =
  | "approve-and-publish"
  | "approve-only"
  | "publish-only"
  | "activate"
  | null;

export function resolvePrimaryWorkflowAction(
  version: Pick<
    OrgStructureVersionMeta,
    "status" | "isOperationalForCompany" | "isPendingOperationalActivation"
  >,
  caps: {
    canApprove: boolean;
    canPublish: boolean;
    canActivate: boolean;
  },
): PrimaryWorkflowAction {
  if (version.isOperationalForCompany) {
    return null;
  }
  if (version.status === "PROPOSED" && caps.canApprove && caps.canPublish) {
    return "approve-and-publish";
  }
  if (version.status === "PROPOSED" && caps.canApprove && !caps.canPublish) {
    return "approve-only";
  }
  if (version.status === "APPROVED" && caps.canPublish) {
    return "publish-only";
  }
  if (
    (version.status === "PUBLISHED" || version.status === "SUPERSEDED") &&
    caps.canActivate
  ) {
    return "activate";
  }
  return null;
}

export function primaryWorkflowActionLabel(action: PrimaryWorkflowAction): string | null {
  switch (action) {
    case "approve-and-publish":
      return "تأیید و انتشار نسخه";
    case "approve-only":
      return "تأیید نسخه";
    case "publish-only":
      return "انتشار نسخه";
    case "activate":
      return "عملیاتی‌سازی نسخه";
    default:
      return null;
  }
}

/** وضعیت نمایشی آمادگی انتشار (مشتق از preflight، بدون status دیتابیس). */
export type ApprovedPublishGateState =
  | "idle"
  | "loading"
  | "error"
  | "blocked"
  | "ready";

export function resolveApprovedPublishGateState(input: {
  versionStatus: string;
  preflightLoading: boolean;
  preflightError: boolean;
  preflightSuccess: boolean;
  hasBlockingConflicts: boolean;
}): ApprovedPublishGateState {
  if (input.versionStatus !== "APPROVED") {
    return "idle";
  }
  if (input.preflightLoading) {
    return "loading";
  }
  if (input.preflightError) {
    return "error";
  }
  if (!input.preflightSuccess) {
    return "loading";
  }
  if (input.hasBlockingConflicts) {
    return "blocked";
  }
  return "ready";
}

export function workflowNextStepHint(
  version: Pick<
    OrgStructureVersionMeta,
    | "status"
    | "isOperationalForCompany"
    | "isPendingOperationalActivation"
    | "isLatestPublishedForCompany"
  >,
  publishGate?: ApprovedPublishGateState,
  criticalCount?: number,
): string {
  if (version.isOperationalForCompany) {
    return "این نسخه اکنون ساختار عملیاتی شرکت است. برای تغییر ساختار عملیاتی، نسخه منتشرشدهٔ دیگری را عملیاتی کنید.";
  }
  if (version.status === "PROPOSED") {
    return "اقدام بعدی: تأیید رسمی (ثبت مصوبه)؛ انتشار نسخهٔ ثبت‌شده جدا از عملیاتی‌سازی است و ساختار عملیاتی شرکت را تا زمان اعمال نسخه تغییر نمی‌دهد.";
  }
  if (version.status === "APPROVED") {
    if (publishGate === "loading" || publishGate === "idle") {
      return "نسخه تأیید شده است. در حال بررسی آمادگی انتشار…";
    }
    if (publishGate === "error") {
      return "نسخه تأیید شده است؛ نتیجهٔ بررسی قبل از انتشار در دسترس نیست. لطفاً دوباره تلاش کنید.";
    }
    if (publishGate === "blocked") {
      const n = criticalCount ?? 0;
      return n > 0
        ? `تأیید نسخه ثبت شده است، اما انتشار به دلیل وجود ${n} مانع ساختاری متوقف شده است.`
        : "تأیید نسخه ثبت شده است، اما انتشار به دلیل موانع ساختاری متوقف شده است.";
    }
    if (publishGate === "ready") {
      return "نسخه تأیید شده و برای انتشار رسمی آماده است. اقدام بعدی: انتشار نسخهٔ ثبت‌شده.";
    }
    return "نسخه تأیید شده است.";
  }
  if (version.status === "PUBLISHED" || version.status === "SUPERSEDED") {
    if (version.isPendingOperationalActivation) {
      return "نسخه منتشر شده اما هنوز روی ساختار عملیاتی اعمال نشده است. اقدام بعدی: عملیاتی‌سازی.";
    }
    return "این نسخه منتشرشده است. در صورت نیاز می‌توانید آن را عملیاتی کنید.";
  }
  return "تاریخچه و وضعیت این نسخه را در خط زمانی زیر ببینید.";
}

export function canEnableApproveAndPublishAction(input: {
  effectiveFrom: string;
  approveDateInFuture: boolean;
  finalConfirm: boolean;
  pending: boolean;
}): boolean {
  if (input.pending || !input.effectiveFrom || input.approveDateInFuture) {
    return false;
  }
  return input.finalConfirm;
}