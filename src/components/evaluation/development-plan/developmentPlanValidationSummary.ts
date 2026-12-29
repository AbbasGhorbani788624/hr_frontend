import type { DevelopmentPlanActionIssue } from "./developmentPlanActionValidation";

export type SchedulingIssueSummary = {
  prerequisite: number;
  horizon: number;
  endBeforeStart: number;
  missingDates: number;
  other: number;
  canAutoFix: boolean;
  headlineFa: string;
  hintFa: string;
};

export const summarizeSchedulingIssues = (
  issues: DevelopmentPlanActionIssue[],
): SchedulingIssueSummary => {
  let prerequisite = 0;
  let horizon = 0;
  let endBeforeStart = 0;
  let missingDates = 0;
  let other = 0;

  for (const issue of issues) {
    switch (issue.code) {
      case "START_BEFORE_PREREQUISITE":
        prerequisite += 1;
        break;
      case "OUTSIDE_HORIZON":
        horizon += 1;
        break;
      case "END_BEFORE_START":
        endBeforeStart += 1;
        break;
      case "MISSING_DATES":
        missingDates += 1;
        break;
      default:
        other += 1;
    }
  }

  const parts: string[] = [];
  if (prerequisite > 0) {
    parts.push("شروع بعضی اقدامات قبل از پایان پیش‌نیاز است");
  }
  if (horizon > 0) {
    parts.push("پایان بعضی اقدامات از افق زمانی برنامه فراتر است");
  }
  if (endBeforeStart > 0) {
    parts.push("تاریخ پایان قبل از شروع است");
  }
  if (missingDates > 0) {
    parts.push("تاریخ‌های ناقص دارید");
  }

  const headlineFa =
    parts.length > 0
      ? `خطای زمان‌بندی: ${parts.join("؛ ")}.`
      : "خطای زمان‌بندی وجود دارد.";

  const canAutoFix = prerequisite > 0 || horizon > 0;

  const hintFa = canAutoFix
    ? "«اصلاح خودکار» پیش‌نیازها را هم‌تراز و اقدامات را در افق نگه می‌دارد؛ یا در جزئیات هر اقدام دستی ویرایش کنید."
    : "تاریخ‌ها را در جزئیات اقدام اصلاح کنید.";

  return {
    prerequisite,
    horizon,
    endBeforeStart,
    missingDates,
    other,
    canAutoFix,
    headlineFa,
    hintFa,
  };
};