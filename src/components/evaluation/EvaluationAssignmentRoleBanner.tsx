import { Link } from "react-router";

type EvaluationAssignmentRoleBannerProps = {
  isEvaluator: boolean;
  isEvaluatee: boolean;
  isCompanyAdmin: boolean;
  evaluateeName: string;
  evaluatorName: string;
  cycleId?: string | null;
  /** پیش‌فرض: کارتابل مشارکت همان دوره */
  backTo?: string;
  backLabel?: string;
  /** برای بازگشت به /evaluation و باز کردن همان دوره (تب تخصیص‌ها) */
  backState?: { selectCycleId: string };
};

export function EvaluationAssignmentRoleBanner({
  isEvaluator,
  isEvaluatee,
  isCompanyAdmin,
  evaluateeName,
  evaluatorName,
  cycleId,
  backTo,
  backLabel,
  backState,
}: EvaluationAssignmentRoleBannerProps) {
  let roleLabel: string;
  let detail: string;

  if (isEvaluator) {
    roleLabel = "نقش شما: ارزیاب";
    detail = `ارزیابی‌شونده: ${evaluateeName}`;
  } else if (isEvaluatee) {
    roleLabel = "نقش شما: ارزیابی‌شونده";
    detail = `ارزیاب: ${evaluatorName}`;
  } else if (isCompanyAdmin) {
    roleLabel = "نقش شما: مدیر شرکت";
    detail =
      "در فاز آغاز می‌توانید اهداف را بازبینی و تأیید کنید؛ تأیید ارزیابی‌شونده پس از تأیید شما و ارزیاب انجام می‌شود.";
  } else {
    roleLabel = "دسترسی محدود";
    detail = "شما در این تخصیص نقش ارزیاب یا ارزیابی‌شونده ندارید.";
  }

  const participationBackTo = cycleId
    ? `/evaluation/participation/cycles/${encodeURIComponent(cycleId)}`
    : "/evaluation/participation";
  const linkTo = backTo ?? participationBackTo;
  const linkLabel = backLabel ?? "بازگشت به کارتابل";

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary-light/15 p-4 sm:flex-row sm:items-center sm:justify-between"
      role="status"
    >
      <div>
        <p className="text-sm font-bold text-text-primary">{roleLabel}</p>
        <p className="mt-1 text-xs leading-5 text-text-secondary">{detail}</p>
      </div>
      <Link
        to={linkTo}
        state={backState}
        className="shrink-0 text-xs font-semibold text-primary hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        {linkLabel}
      </Link>
    </div>
  );
}