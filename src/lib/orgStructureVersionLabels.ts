export const orgStructureVersionStatusLabel: Record<string, string> = {
  PROPOSED: "پیش‌نویس",
  APPROVED: "تأییدشده",
  PUBLISHED: "منتشرشده",
  SUPERSEDED: "جایگزین‌شده",
  ARCHIVED: "بایگانی‌شده",
};

export const orgStructureVersionSourceLabel: Record<string, string> = {
  LIVE_STRUCTURE: "ثبت از ساختار جاری",
  BASE_VERSION: "ایجاد از نسخهٔ مبنا",
  BLANK: "طراحی از صفر",
};

export function isOrgStructureEffectiveFromFuture(
  validFrom: string | null | undefined,
  todayIso = new Date().toISOString().slice(0, 10),
): boolean {
  return Boolean(validFrom && validFrom > todayIso);
}

/** نشان نقش نسخه در سطح شرکت (جدول فهرست) */
export function versionCompanyRoleBadgeLabel(
  version: { id: string; status: string },
  publishedVersionId: string | null,
  operationalVersionId: string | null,
): string | null {
  if (operationalVersionId === version.id) {
    return "عملیاتی جاری";
  }
  if (publishedVersionId === version.id) {
    return "رسمی جاری";
  }
  if (version.status === "PROPOSED") {
    return null;
  }
  if (version.status === "SUPERSEDED") {
    return "منتشرشده قدیمی";
  }
  if (version.status === "PUBLISHED") {
    return "منتشرشده قدیمی";
  }
  return null;
}

/** ستون «وضعیت عملیاتی» در جدول فهرست نسخه‌ها */
export function versionOperationalTableLabel(
  version: { id: string; status: string },
  operationalVersionId: string | null,
): string {
  if (operationalVersionId && operationalVersionId === version.id) {
    return "عملیاتی جاری";
  }
  if (version.status === "PUBLISHED" || version.status === "SUPERSEDED") {
    return "غیرفعال";
  }
  return "—";
}

export function versionIsActivatable(
  version: { status: string; isOperationalForCompany?: boolean },
): boolean {
  return (
    (version.status === "PUBLISHED" || version.status === "SUPERSEDED") &&
    !version.isOperationalForCompany
  );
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
    return "ساختار عملیاتی فعلی";
  }
  if (version.isPendingOperationalActivation) {
    return "منتشرشده · هنوز عملیاتی نشده";
  }
  if (version.status === "PUBLISHED" && version.isLatestPublishedForCompany) {
    return "منتشرشده";
  }
  return null;
}

export function versionStatusClass(status: string): string {
  switch (status) {
    case "PUBLISHED":
      return "text-success";
    case "APPROVED":
      return "text-primary";
    case "PROPOSED":
      return "text-warning";
    case "SUPERSEDED":
      return "text-text-secondary";
    default:
      return "text-text-secondary";
  }
}