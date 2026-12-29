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

export function workflowNextStepHint(
  version: Pick<
    OrgStructureVersionMeta,
    | "status"
    | "isOperationalForCompany"
    | "isPendingOperationalActivation"
    | "isLatestPublishedForCompany"
  >,
): string {
  if (version.isOperationalForCompany) {
    return "این نسخه اکنون ساختار عملیاتی شرکت است. برای تغییر ساختار عملیاتی، نسخه منتشرشدهٔ دیگری را عملیاتی کنید.";
  }
  if (version.status === "PROPOSED") {
    return "اقدام بعدی: تأیید رسمی (ثبت مصوبه)؛ انتشار Snapshot جداگانه است و ساختار عملیاتی (Live) را تا زمان عملیاتی‌سازی تغییر نمی‌دهد.";
  }
  if (version.status === "APPROVED") {
    return "نسخه تأیید شده است. اقدام بعدی: انتشار رسمی برای قفل شدن Snapshot.";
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