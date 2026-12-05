export const departmentManagerStatusLabel: Record<string, string> = {
  NO_MANAGER_POSITION: "پست مدیر تعیین نشده است",
  VACANT: "پست مدیر هنوز توسط کارمندی اشغال نشده است",
  AMBIGUOUS: "چند کارمند فعال روی پست مدیر — نامشخص",
  OK: "فعال",
};

export const assignmentTimingLabel: Record<string, string> = {
  ACTIVE: "فعال",
  FUTURE: "انتساب آینده",
  ENDED: "پایان‌یافته",
  INACTIVE_STATUS: "غیرفعال",
  NONE: "بدون انتساب",
};

export const directManagerReasonLabel: Record<string, string> = {
  /** بالاترین جایگاه در چارت خطی پست‌ها (ریشه — بدون گزارش‌دهی به پست دیگر). */
  NO_PARENT_POSITION:
    "ریشه سلسله‌مراتب پست‌ها — پست بالادست تعریف نشده (مرتبط با نقش ادمین سیستم نیست)",
  PARENT_POSITION_VACANT: "پست بالادست بدون اشغال‌کننده فعال",
  /** معادل نمایشی برای PARENT_POSITION_VACANT در مستندات */
  PARENT_POSITION_UNOCCUPIED: "پست بالادست بدون اشغال‌کننده فعال",
  AMBIGUOUS_PARENT_OCCUPANT: "چند نفر روی پست بالادست — مدیر مستقیم نامشخص",
};

export function formatManagerPerson(
  person: { firstName?: string | null; lastName?: string | null; name?: string | null } | null,
): string {
  if (!person) return "";
  if (person.name) return person.name;
  return [person.firstName, person.lastName].filter(Boolean).join(" ").trim();
}