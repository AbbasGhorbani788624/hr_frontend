import { calendarTodayIso } from "../utils/calendarToday";
import type { DevelopmentPlanAction, DevelopmentPlanStatus } from "./developmentPlanApi";

const PERSIAN_CHAR = /[\u0600-\u06FF]/;

const KNOWN_NARRATIVE_ERRORS = new Set([
  "خروجی پیش‌نویس برنامه از هوش مصنوعی دریافت نشد",
  "محتوای پیش‌نویس برنامه معتبر نبود؛ دوباره درخواست دهید",
  "تولید برنامه توسعه ناموفق بود",
  "سرویس هوش مصنوعی در تهیه برنامه توسعه در دسترس نبود",
  "محدودیت درخواست به سرویس هوش مصنوعی؛ کمی بعد دوباره تلاش کنید",
  "زمان پاسخ سرویس هوش مصنوعی به پایان رسید",
  "سرویس هوش مصنوعی پیکربندی نشده است",
  "خروجی برنامه توسعه خالی بود",
]);

const KNOWN_ACTIONS_ERRORS = new Set([
  "تولید اقدامات ناموفق بود",
  "سرویس هوش مصنوعی در تهیه برنامه توسعه در دسترس نبود",
  "اقدامات تولیدشده خالی بود",
]);

const TECHNICAL_ERROR_PATTERN =
  /Provider|API key|ECONNRESET|timeout|Error:|must have|ENOENT|FST_ERR|Prisma|axios/i;

const isUserFacingDevelopmentPlanMessage = (message: string) => {
  if (KNOWN_NARRATIVE_ERRORS.has(message) || KNOWN_ACTIONS_ERRORS.has(message)) {
    return true;
  }
  if (!PERSIAN_CHAR.test(message)) {
    return false;
  }
  return !TECHNICAL_ERROR_PATTERN.test(message);
};

export const formatDevelopmentPlanNarrativeError = (
  raw: string | null | undefined,
): string | null => {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) {
    return null;
  }
  if (isUserFacingDevelopmentPlanMessage(trimmed)) {
    return trimmed;
  }
  return "تهیه پیش‌نویس برنامه ناموفق بود. لطفاً چند دقیقه بعد دوباره «درخواست برنامه پیشنهادی» را بزنید.";
};

export const formatDevelopmentPlanActionsError = (
  raw: string | null | undefined,
): string | null => {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) {
    return null;
  }
  if (isUserFacingDevelopmentPlanMessage(trimmed)) {
    return trimmed;
  }
  return "تولید اقدامات اجرایی ناموفق بود. پس از بررسی پیش‌نویس، دوباره «تولید اقدامات» را امتحان کنید.";
};

export const developmentPlanStatusLabel = (status: DevelopmentPlanStatus) => {
  switch (status) {
    case "NOT_REQUESTED":
      return "درخواست نشده";
    case "GENERATING_NARRATIVE":
      return "در حال تهیه برنامه";
    case "NARRATIVE_READY":
      return "پیش‌نویس برنامه آماده";
    case "GENERATING_ACTIONS":
      return "در حال تولید اقدامات";
    case "ACTIONS_DRAFT":
      return "در حال اجرا (پیش‌نویس)";
    case "LOCKED":
      return "در حال اجرا";
    case "FAILED":
      return "خطا در تهیه برنامه";
    default:
      return status;
  }
};

export type ActionTimelineStatus = "on_track" | "at_risk" | "delayed" | "completed";

export const actionTimelineStatus = (
  action: DevelopmentPlanAction,
  todayIso = calendarTodayIso(),
): ActionTimelineStatus => {
  if (action.progressPercent >= 100) {
    return "completed";
  }
  if (todayIso > action.endDate) {
    return "delayed";
  }
  const start = new Date(`${action.startDate}T12:00:00.000Z`).getTime();
  const end = new Date(`${action.endDate}T12:00:00.000Z`).getTime();
  const today = new Date(`${todayIso}T12:00:00.000Z`).getTime();
  const span = Math.max(end - start, 1);
  const elapsed = Math.min(Math.max(today - start, 0), span);
  const expectedProgress = (elapsed / span) * 100;
  const daysLeft = Math.round((end - today) / (24 * 60 * 60 * 1000));
  if (daysLeft <= 3 && action.progressPercent < expectedProgress - 10) {
    return "at_risk";
  }
  if (action.progressPercent + 5 < expectedProgress) {
    return "at_risk";
  }
  return "on_track";
};

export const actionTimelineLabel: Record<ActionTimelineStatus, string> = {
  on_track: "طبق برنامه",
  at_risk: "در معرض تأخیر",
  delayed: "تأخیر",
  completed: "تکمیل شده",
};

export const actionStatusLabel = (action: DevelopmentPlanAction) => {
  if (action.progressPercent >= 100) {
    return "تکمیل شده";
  }
  if (action.progressPercent > 0) {
    return "در حال انجام";
  }
  return "شروع نشده";
};