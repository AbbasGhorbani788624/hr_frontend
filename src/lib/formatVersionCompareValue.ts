import type { ManagementLevel, PositionType } from "../components/positions/positionSchema";

const POSITION_TYPE_LABELS: Record<PositionType, string> = {
  MANAGERIAL: "مدیریتی",
  SUPERVISORY: "سرپرستی",
  EXPERT: "متخصص",
  OPERATIONAL: "عملیاتی",
  ADMINISTRATIVE: "اداری",
  SUPPORT: "پشتیبانی",
  TRAINEE: "کارآموز",
};

const MANAGEMENT_LEVEL_LABELS: Record<ManagementLevel, string> = {
  TOP: "عالی",
  MIDDLE: "میانی",
  FIRST_LINE: "اول",
};

const RECORD_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "فعال",
  INACTIVE: "غیرفعال",
  DRAFT: "پیش‌نویس",
  ARCHIVED: "بایگانی",
};

export function formatVersionCompareValue(
  value: unknown,
  options?: { field?: string; fieldLabel?: string },
): string {
  if (value === true) {
    return "بله";
  }
  if (value === false) {
    return "خیر";
  }
  if (value == null || value === "") {
    return "—";
  }

  const field = options?.field;
  const fieldLabel = options?.fieldLabel;
  const raw = String(value);

  if (field === "positionType" || fieldLabel === "نوع پست") {
    return POSITION_TYPE_LABELS[raw as PositionType] ?? raw;
  }
  if (field === "managementLevel" || fieldLabel === "سطح مدیریت") {
    return MANAGEMENT_LEVEL_LABELS[raw as ManagementLevel] ?? raw;
  }
  if (field === "status" || fieldLabel === "وضعیت") {
    return RECORD_STATUS_LABELS[raw] ?? raw;
  }

  return raw;
}