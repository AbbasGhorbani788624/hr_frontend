export const orgStructureVersionStatusLabel: Record<string, string> = {
  PROPOSED: "پیشنهادی",
  APPROVED: "تصویب‌شده",
  PUBLISHED: "منتشرشده",
  SUPERSEDED: "جایگزین‌شده",
  ARCHIVED: "بایگانی‌شده",
};

export const orgStructureVersionSourceLabel: Record<string, string> = {
  LIVE_STRUCTURE: "ثبت از ساختار جاری",
  BASE_VERSION: "ایجاد از نسخهٔ مبنا",
};

export function isOrgStructureEffectiveFromFuture(
  validFrom: string | null | undefined,
  todayIso = new Date().toISOString().slice(0, 10),
): boolean {
  return Boolean(validFrom && validFrom > todayIso);
}

export function versionOperationalBadgeLabel(
  version: {
    status: string;
    isOperationalForCompany?: boolean;
    isPendingOperationalActivation?: boolean;
    isLatestPublishedForCompany?: boolean;
  },
): string | null {
  if (version.isOperationalForCompany) {
    return "عملیاتی";
  }
  if (version.isPendingOperationalActivation) {
    return "غیرعملیاتی";
  }
  if (version.status === "PUBLISHED" && version.isLatestPublishedForCompany) {
    return "منتشرشده";
  }
  return null;
}

export function versionStatusClass(status: string): string {
  switch (status) {
    case "PUBLISHED":
      return "bg-success/15 text-success";
    case "APPROVED":
      return "bg-primary/15 text-primary";
    case "PROPOSED":
      return "bg-warning/15 text-warning";
    case "SUPERSEDED":
      return "bg-text-secondary/10 text-text-secondary";
    default:
      return "bg-border text-text-secondary";
  }
}