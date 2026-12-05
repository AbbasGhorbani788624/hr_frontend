import type { OrgScope } from "./types";

type PublishCopy = {
  sectionTitle: string;
  sectionHint: string;
  publishedLabel: string;
  unpublishedLabel: string;
  editingLabel: string;
  editingHintActive: string;
  editingHintEmpty: string;
  applyButton: string;
  applyConfirm: string;
  applySuccess: string;
  applyError: string;
  advancedApplyHint: string;
  profileActiveView: string;
  profileDraftView: string;
  profilePendingView: string;
};

const byScope: Record<Exclude<OrgScope, "EMPLOYEE">, PublishCopy> = {
  COMPANY: {
    sectionTitle: "انتظارات منبع شرکت",
    sectionHint:
      "فقط انتظارات تعریف‌شده برای شرکت؛ مستقل از واحد، پست و شغل. پس از ثبت نهایی در محاسبهٔ انتظارات کارمند (همراه سایر منابع) لحاظ می‌شود.",
    publishedLabel: "انتظارات این منبع (شرکت) فعال و ثبت شده است.",
    unpublishedLabel: "انتظارات این منبع (شرکت) هنوز ثبت نهایی نشده است.",
    editingLabel:
      "پیش‌نویس دارید؛ تا ثبت نهایی، تعریف فعال قبلی همین منبع (در صورت وجود) معتبر است.",
    editingHintActive: "برای تغییر، «شروع ویرایش» را بزنید.",
    editingHintEmpty:
      "شایستگی اضافه کنید؛ سپس در صورت نیاز «ثبت انتظارات این منبع» را بزنید.",
    applyButton: "ثبت انتظارات این منبع",
    applyConfirm:
      "با ثبت نهایی، انتظارات فعال همین منبع (شرکت) به‌روز می‌شود و در ترکیب انتظارات کارمندان استفاده خواهد شد. ادامه می‌دهید؟",
    applySuccess: "انتظارات منبع شرکت ثبت شد.",
    applyError: "ثبت ناموفق بود.",
    advancedApplyHint: "ثبت نهایی فقط همین منبع را فعال می‌کند.",
    profileActiveView: "فعال — منبع شرکت",
    profileDraftView: "پیش‌نویس — منبع شرکت",
    profilePendingView: "در انتظار تأیید — منبع شرکت",
  },
  DEPARTMENT: {
    sectionTitle: "انتظارات منبع واحد سازمانی",
    sectionHint:
      "فقط انتظارات همین واحد؛ مستقل از شرکت، پست و شغل. در محاسبهٔ انتظارات کارمندان این واحد با سایر منابع ترکیب می‌شود.",
    publishedLabel: "انتظارات این واحد فعال و ثبت شده است.",
    unpublishedLabel: "انتظارات این واحد هنوز ثبت نهایی نشده است.",
    editingLabel: "در حال ویرایش؛ تغییرات هنوز ثبت نهایی نشده‌اند.",
    editingHintActive: "برای تغییر، «شروع ویرایش» را بزنید.",
    editingHintEmpty: "شایستگی اضافه کنید یا «ذخیره پیش‌نویس» را بزنید.",
    applyButton: "ثبت انتظارات این منبع",
    applyConfirm:
      "با ثبت نهایی، انتظارات فعال همین واحد به‌روز می‌شود. ادامه می‌دهید؟",
    applySuccess: "انتظارات منبع واحد ثبت شد.",
    applyError: "ثبت ناموفق بود.",
    advancedApplyHint: "ثبت نهایی فقط همین منبع را فعال می‌کند.",
    profileActiveView: "فعال — منبع واحد",
    profileDraftView: "پیش‌نویس — منبع واحد",
    profilePendingView: "در انتظار تأیید — منبع واحد",
  },
  POSITION: {
    sectionTitle: "انتظارات منبع پست سازمانی",
    sectionHint:
      "فقط انتظارات همین پست؛ مستقل از شرکت، واحد و شغل. در محاسبهٔ انتظارات کارمندان این پست با سایر منابع ترکیب می‌شود.",
    publishedLabel: "انتظارات این پست فعال و ثبت شده است.",
    unpublishedLabel: "انتظارات این پست هنوز ثبت نهایی نشده است.",
    editingLabel: "در حال ویرایش؛ تغییرات هنوز ثبت نهایی نشده‌اند.",
    editingHintActive: "برای تغییر، «شروع ویرایش» را بزنید.",
    editingHintEmpty: "شایستگی اضافه کنید یا «ذخیره پیش‌نویس» را بزنید.",
    applyButton: "ثبت انتظارات این منبع",
    applyConfirm:
      "با ثبت نهایی، انتظارات فعال همین پست به‌روز می‌شود. ادامه می‌دهید؟",
    applySuccess: "انتظارات منبع پست ثبت شد.",
    applyError: "ثبت ناموفق بود.",
    advancedApplyHint: "ثبت نهایی فقط همین منبع را فعال می‌کند.",
    profileActiveView: "فعال — منبع پست",
    profileDraftView: "پیش‌نویس — منبع پست",
    profilePendingView: "در انتظار تأیید — منبع پست",
  },
  JOB: {
    sectionTitle: "انتظارات منبع شغل",
    sectionHint:
      "فقط انتظارات همین شغل؛ مستقل از شرکت، واحد و پست. در محاسبهٔ انتظارات کارمندان این شغل با سایر منابع ترکیب می‌شود.",
    publishedLabel: "انتظارات این شغل فعال و ثبت شده است.",
    unpublishedLabel: "انتظارات این شغل هنوز ثبت نهایی نشده است.",
    editingLabel: "در حال ویرایش؛ تغییرات هنوز ثبت نهایی نشده‌اند.",
    editingHintActive: "برای تغییر، «شروع ویرایش» را بزنید.",
    editingHintEmpty: "شایستگی اضافه کنید یا «ذخیره پیش‌نویس» را بزنید.",
    applyButton: "ثبت انتظارات این منبع",
    applyConfirm:
      "با ثبت نهایی، انتظارات فعال همین شغل به‌روز می‌شود. ادامه می‌دهید؟",
    applySuccess: "انتظارات منبع شغل ثبت شد.",
    applyError: "ثبت ناموفق بود.",
    advancedApplyHint: "ثبت نهایی فقط همین منبع را فعال می‌کند.",
    profileActiveView: "فعال — منبع شغل",
    profileDraftView: "پیش‌نویس — منبع شغل",
    profilePendingView: "در انتظار تأیید — منبع شغل",
  },
};

export function expectationsPublishCopy(scope: OrgScope): PublishCopy {
  if (scope === "EMPLOYEE") {
    return byScope.COMPANY;
  }
  return byScope[scope];
}

export function profileViewLabelForScope(
  scope: OrgScope,
  status: string,
): string {
  const c = expectationsPublishCopy(scope);
  if (status === "ACTIVE") return c.profileActiveView;
  if (status === "PENDING_APPROVAL") return c.profilePendingView;
  if (status === "DRAFT") return c.profileDraftView;
  return status;
}