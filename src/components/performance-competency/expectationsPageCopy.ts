import type { OrgScope } from "./types";

export type GoalCreationMode = "manual" | "ai";

export function goalCreationMode(scope: OrgScope): GoalCreationMode | null {
  if (
    scope === "COMPANY" ||
    scope === "DEPARTMENT" ||
    scope === "POSITION" ||
    scope === "JOB"
  ) {
    return "manual";
  }
  return null;
}

export const expectationsEvaluationContrast =
  "اینجا «انتظارات سازمانی» (EntityProfile) را برای شرکت، واحد، پست، شغل یا کارمند تعریف می‌کنید. این با «اهداف این دوره» در فضای کار تخصیص ارزیابی فرق دارد؛ آن‌ها فقط برای یک تخصیص و یک دورهٔ فعال هستند.";

export const expectationsPageGuide =
  "گام ۱: مالک را در پنل ثابت بالا انتخاب کنید. گام ۲: با تب «اهداف عملکردی» یا «شایستگی‌ها» محتوا را برای همان مالک تعریف یا با AI پیشنهاد بگیرید.";

export const goalsTabGuide =
  "برای شرکت، واحد، پست و شغل هر هدف را دستی اضافه کنید؛ فقط عنوان و شرح هدف لازم است.";

export const competencyTabGuide =
  "شایستگی‌های مدیر را برای هر مالک با فرم اضافه کنید. خروجی AI در پروفایل جدا نمایش داده می‌شود (فقط مشاهده). برای کارمند: گام ۱ سطح «کارمند»، گام ۲ انتخاب فهرست، سپس ویرایش برای هر نفر.";

export function competencyScopeHint(scope: OrgScope): string {
  switch (scope) {
    case "COMPANY":
      return "شایستگی‌های مشترک کل سازمان را تعریف کنید؛ افزودن از بانک شایستگی‌ها.";
    case "DEPARTMENT":
      return "انتظارات واحد برای کارکنان همان واحد؛ می‌توانید چند شایستگی با سطح مورد انتظار ثبت کنید.";
    case "POSITION":
      return "شایستگی‌های مرتبط با این پست؛ مدیر تعریف می‌کند و AI (در صورت وجود) زیر فهرست جدا نشان داده می‌شود.";
    case "JOB":
      return "شایستگی‌های شغل؛ تعریف مدیر مستقل از پیشنهادهای AI است.";
    case "EMPLOYEE":
      return "برای افزودن دسته‌ای، چند کارمند انتخاب کنید؛ برای مشاهده و ویرایش، یک کارمند را به‌عنوان فعال برگزینید.";
    default:
      return "";
  }
}

export function goalModeLabel(mode: GoalCreationMode): string {
  return mode === "ai" ? "تعریف با هوش مصنوعی" : "تعریف دستی";
}

export function goalModeHint(scope: OrgScope): string {
  const mode = goalCreationMode(scope);
  if (mode === "manual") {
    return "با دکمهٔ «افزودن هدف عملکردی» عنوان و شرح هر هدف را ثبت کنید.";
  }
  return "";
}

export const structureLinkHint =
  "برای نتیجهٔ بهتر AI، هدف و شرح پست/شغل را در صفحهٔ ساختار سازمانی تکمیل کنید.";
