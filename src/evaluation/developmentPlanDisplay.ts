import { calendarTodayIso } from "../utils/calendarToday";
import type { DevelopmentPlanAction, DevelopmentPlanStatus } from "./developmentPlanApi";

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