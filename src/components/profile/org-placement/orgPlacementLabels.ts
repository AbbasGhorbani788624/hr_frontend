import { formatPersianDate } from "../profileTableUtils";

export function linkStatusLabel(status: string | undefined) {
  switch (status) {
    case "VALID":
      return "از انتساب هم‌زمان پست و شغل";
    case "NOT_LINKED":
      return "انتساب شغل با پست هم‌زمان نیست";
    case "JOB_NOT_ASSIGNED":
      return "شغل فعال تخصیص داده نشده";
    default:
      return undefined;
  }
}

export function occupantLabel(
  vacant: boolean,
  ambiguous: boolean,
  name: string | null,
) {
  if (ambiguous) {
    return "چند اشغال‌دار فعال";
  }
  if (name?.trim()) {
    return name;
  }
  if (vacant) {
    return "پست خالی";
  }
  return "تعریف نشده";
}

export function linkPeriodLabel(
  from: string | null | undefined,
  to: string | null | undefined,
) {
  if (!from) {
    return "ثبت نشده";
  }
  return `${formatPersianDate(from)}${to ? ` تا ${formatPersianDate(to)}` : " به بعد"}`;
}