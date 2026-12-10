import type { PositionAssignment, PositionAssignmentStatus } from "./positionProfileSchema";

export function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

export function hasAssignmentStarted(assignment: PositionAssignment) {
  return assignment.startDate <= todayUtc();
}

export function isPendingStart(assignment: PositionAssignment) {
  return (
    assignment.status === "ACTIVE" && assignment.startDate > todayUtc()
  );
}

export function hasOperationalProfile(assignment: PositionAssignment) {
  const performanceCount = assignment.performance.performances.length;
  const competencyCount = assignment.competencies.competencies.length;
  const performanceText = assignment.performance.description?.trim();
  const competencyText = assignment.competencies.description?.trim();

  return (
    performanceCount > 0 ||
    competencyCount > 0 ||
    Boolean(performanceText) ||
    Boolean(competencyText)
  );
}

export type AssignmentDisplayStatus = {
  label: string;
  tone: "success" | "warning" | "neutral" | "danger" | "muted";
  hint?: string;
};

const baseStatusLabels: Record<PositionAssignmentStatus, string> = {
  ACTIVE: "فعال",
  SUSPENDED: "معلق",
  ENDED: "خاتمه‌یافته",
  CANCELLED: "لغوشده",
};

export function getAssignmentDisplayStatus(
  assignment: PositionAssignment,
  options?: { archived?: boolean },
): AssignmentDisplayStatus {
  if (options?.archived || assignment.deletedAt) {
    return {
      label: "حذف‌شده از فهرست",
      tone: "muted",
      hint: "سوابق وابسته در آرشیو پروفایل باقی مانده‌اند.",
    };
  }

  if (assignment.status === "ACTIVE" && isPendingStart(assignment)) {
    return {
      label: "در انتظار شروع",
      tone: "warning",
      hint: "تاریخ شروع هنوز فرا نرسیده است.",
    };
  }

  const toneMap: Record<
    PositionAssignmentStatus,
    AssignmentDisplayStatus["tone"]
  > = {
    ACTIVE: "success",
    SUSPENDED: "warning",
    ENDED: "neutral",
    CANCELLED: "danger",
  };

  return {
    label: baseStatusLabels[assignment.status],
    tone: toneMap[assignment.status],
  };
}

export const assignmentActionCopy = {
  correct: {
    title: "اصلاح اطلاعات",
    intro:
      "اطلاعات این انتساب اصلاح می‌شود و سابقه مربوط به همین انتساب باقی می‌ماند.",
    detail:
      "این عملیات برای انتقال کارمند به پست دیگر نیست. فقط وقتی پست یا جزئیات از ابتدا اشتباه ثبت شده است استفاده کنید.",
    history:
      "رویداد اصلاح در تاریخچهٔ مدیریتی ثبت می‌شود؛ سوابق عملکرد و شایستگی حفظ می‌مانند.",
    confirm: "تأیید اصلاح اطلاعات",
  },
  cancel: {
    title: "لغو انتساب",
    intro:
      "این انتساب لغو می‌شود و دیگر به‌عنوان یک انتساب معتبر در نظر گرفته نخواهد شد.",
    detail:
      "لغو فقط زمانی امکان‌پذیر است که فعالیت کارمند در این پست شروع نشده باشد.",
    history: "دلیل لغو در تاریخچهٔ مدیریتی ثبت می‌شود.",
    confirm: "تأیید لغو انتساب",
  },
  end: {
    title: "پایان فعالیت در این پست",
    intro:
      "فعالیت کارمند در این پست پایان می‌یابد.",
    detail:
      "سابقه انتساب و سوابق عملکرد و شایستگی مرتبط حفظ خواهند شد.",
    history: "وضعیت انتساب به «خاتمه‌یافته» تغییر می‌کند.",
    confirm: "تأیید پایان فعالیت",
  },
  delete: {
    title: "حذف از فهرست",
    intro:
      "این انتساب از فهرست عادی پروفایل کنار گذاشته می‌شود.",
    detail:
      "سوابق عملکرد و شایستگی حذف نمی‌شوند؛ بازگردانی از رابط کاربری ممکن نیست.",
    history: "رویداد حذف در تاریخچهٔ مدیریتی ثبت می‌شود.",
    confirm: "حذف از فهرست",
  },
  transfer: {
    title: "انتقال به پست دیگر",
    intro:
      "ابتدا فعالیت در پست فعلی خاتمه می‌یابد، سپس انتساب جدید برای پست مقصد ثبت می‌شود.",
    detail:
      "هر دو سابقه در تاریخچهٔ کاری شما باقی می‌مانند.",
    history: "",
    confirm: "ادامهٔ انتقال",
  },
} as const;