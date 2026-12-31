import type { PublishPreflightConflict } from "./orgStructureVersionTypes";
import type { StructureStepId } from "../components/structure/structureStepSearchParams";

export type VersionConflictEditability = {
  versionStatus: string;
  canCreateVersion: boolean;
  canReturnForCorrection?: boolean;
  /** CTA بازگرداندن در سطح صفحه است؛ روی کارت تکرار نشود. */
  hideCorrectionNavigation?: boolean;
};

export type ConflictNavigationAction =
  | { type: "draft-step"; step: StructureStepId; label: string }
  | { type: "view-snapshot"; label: string }
  | { type: "create-from-version"; label: string }
  | { type: "return-for-correction"; label: string };

export type ConflictPresentation = {
  title: string;
  whatHappened: string;
  whyItMatters: string;
  howToFix: string;
  whereToFix: string;
  lockedVersionNote: string | null;
  navigation: ConflictNavigationAction | null;
  secondaryNavigation: ConflictNavigationAction | null;
};

const draftStepLabels: Record<StructureStepId, string> = {
  units: "واحدهای سازمانی",
  jobs: "مشاغل",
  positions: "پست‌های سازمانی",
  assignments: "انتساب کارکنان",
  overview: "نمای یکپارچه",
  versions: "نسخه‌ها",
};

function quoteEntity(value: string | undefined, fallback: string) {
  const trimmed = value?.trim();
  return trimmed ? `«${trimmed}»` : fallback;
}

function lockedNote(ctx: VersionConflictEditability): string | null {
  if (ctx.versionStatus === "PROPOSED") {
    return null;
  }
  if (ctx.versionStatus === "APPROVED") {
    return "این نسخه قبلاً تأیید شده است. برای تغییر محتوا از «بازگرداندن برای اصلاح» استفاده کنید؛ پس از اصلاح باید دوباره تأیید شود.";
  }
  return "این نسخه در وضعیت قابل ویرایش پیش‌نویس نیست.";
}

function navDraft(
  step: StructureStepId,
  editable: boolean,
): ConflictNavigationAction | null {
  if (!editable) {
    return null;
  }
  return {
    type: "draft-step",
    step,
    label: `رفتن به ${draftStepLabels[step]}`,
  };
}

function navCreateFromVersion(canCreate: boolean): ConflictNavigationAction | null {
  if (!canCreate) {
    return null;
  }
  return {
    type: "create-from-version",
    label: "ایجاد نسخه جدید از این نسخه",
  };
}

type KindSpec = {
  title: string;
  buildWhat: (c: PublishPreflightConflict) => string;
  why: string;
  how: string;
  where: string;
  steps: StructureStepId[];
  prefersPersonnel?: boolean;
};

const KIND_SPECS: Record<string, KindSpec> = {
  SNAPSHOT_POSITION_CAPACITY_EXCEEDED: {
    title: "تعداد متصدیان پست بیشتر از ظرفیت آن است",
    buildWhat: (c) =>
      `برای پست ${quoteEntity(c.positionTitle, "موردنظر")}، تعداد متصدیان اصلی و فعال از ظرفیت تعریف‌شده برای این پست بیشتر است.`,
    why: "تعداد متصدیان اصلی فعال نباید از ظرفیت پست در نسخه ثبت‌شده ساختار بیشتر باشد.",
    how: "یکی از انتساب‌ها را پایان دهید یا از حالت «متصدی اصلی» خارج کنید. در صورت نیاز سازمانی و مطابق سیاست شرکت می‌توانید ظرفیت پست را افزایش دهید.",
    where: "انتساب کارکنان یا مشخصات پست سازمانی",
    steps: ["assignments", "positions"],
  },
  POSITION_CAPACITY_EXCEEDED: {
    title: "تعداد متصدیان پست بیشتر از ظرفیت آن است",
    buildWhat: (c) =>
      `پست ${quoteEntity(c.positionTitle, "موردنظر")} در نسخه ثبت‌شده بیش از ظرفیت مجاز متصدی اصلی فعال دارد.`,
    why: "انتشار نسخه‌ای که با انتساب‌های فعلی یا ثبت‌شده ناسازگار است مجاز نیست.",
    how: "در پیش‌نویس، انتساب‌ها را با ظرفیت پست هم‌تراز کنید؛ یا ظرفیت پست را فقط در صورت تأیید سیاست سازمانی افزایش دهید.",
    where: "انتساب کارکنان یا مشخصات پست",
    steps: ["assignments", "positions"],
  },
  POSITION_ASSIGNMENT_NOT_IN_SNAPSHOT: {
    title: "انتساب پست با نسخه ثبت‌شده هم‌خوان نیست",
    buildWhat: (c) =>
      `${c.employeeName ? `برای ${c.employeeName}، ` : ""}انتساب فعال به پستی است که در این نسخه ثبت‌شده وجود ندارد یا با آن سازگار نیست.`,
    why: "ساختار رسمی نسخه باید با وضعیت انتساب‌های مورد انتظار قابل انتشار باشد.",
    how: "انتساب را در پیش‌نویس اصلاح کنید یا در ماژول پرسنلی، فرد را به پستی منتقل کنید که در این نسخه وجود دارد.",
    where: "انتساب کارکنان یا پرسنلی",
    steps: ["assignments"],
    prefersPersonnel: true,
  },
  POSITION_NOT_IN_SNAPSHOT: {
    title: "پست انتساب در نسخه ثبت‌شده نیست",
    buildWhat: (c) =>
      `پست ${quoteEntity(c.positionTitle, "فعلی")} در محتوای این نسخه ثبت نشده است.`,
    why: "انتساب‌های مرتبط باید به پست‌های موجود در همین نسخه اشاره کنند.",
    how: "انتساب را به پست معتبر در پیش‌نویس تغییر دهید یا پست را در طراحی ساختار اضافه کنید.",
    where: "انتساب کارکنان یا پست‌ها",
    steps: ["assignments", "positions"],
  },
  POSITION_ASSIGNMENT_ON_INACTIVE_SNAPSHOT: {
    title: "انتساب به پست غیرفعال در نسخه",
    buildWhat: (c) =>
      `${c.employeeName ? `${c.employeeName} ` : ""}به پست ${quoteEntity(c.positionTitle, "موردنظر")} متصل است که در این نسخه غیرفعال است.`,
    why: "انتساب فعال به پست غیرفعال در نسخه رسمی مجاز نیست.",
    how: "انتساب را پایان دهید، فرد را به پست فعال منتقل کنید، یا وضعیت پست را در پیش‌نویس اصلاح کنید.",
    where: "انتساب کارکنان یا پست‌ها",
    steps: ["assignments", "positions"],
  },
  POSITION_INACTIVE_IN_SNAPSHOT: {
    title: "پست غیرفعال در نسخه",
    buildWhat: (c) =>
      `پست ${quoteEntity(c.positionTitle, "موردنظر")} در این نسخه غیرفعال است اما انتساب فعال مرتبط وجود دارد.`,
    why: "پست‌های غیرفعال نباید انتساب فعال داشته باشند.",
    how: "انتساب را پایان دهید یا پست را در پیش‌نویس فعال کنید.",
    where: "انتساب کارکنان یا پست‌ها",
    steps: ["assignments", "positions"],
  },
  POSITION_NOT_ACTIVE_IN_SNAPSHOT: {
    title: "انتساب پست با وضعیت نسخه سازگار نیست",
    buildWhat: (c) =>
      `انتساب فعال به پست ${quoteEntity(c.positionTitle, "موردنظر")} با وضعیت ثبت‌شده در این نسخه هم‌خوان نیست.`,
    why: "انتشار نسخه ناسازگار با انتساب‌های ثبت‌شده مسدود می‌شود.",
    how: "انتساب یا وضعیت پست را در پیش‌نویس اصلاح کنید.",
    where: "انتساب کارکنان",
    steps: ["assignments"],
  },
  JOB_ASSIGNMENT_NOT_IN_SNAPSHOT: {
    title: "انتساب شغلی با نسخه ثبت‌شده هم‌خوان نیست",
    buildWhat: (c) =>
      `${c.employeeName ? `برای ${c.employeeName}، ` : ""}انتساب شغلی فعال با مشاغل این نسخه سازگار نیست.`,
    why: "شغل‌های انتساب‌یافته باید در نسخه ثبت‌شده ساختار وجود داشته باشند.",
    how: "انتساب شغلی را در پیش‌نویس یا در پرسنلی به شغل معتبر تغییر دهید.",
    where: "انتساب کارکنان",
    steps: ["assignments"],
    prefersPersonnel: true,
  },
  JOB_NOT_IN_SNAPSHOT: {
    title: "شغل انتساب در نسخه نیست",
    buildWhat: (c) =>
      `شغل ${quoteEntity(c.jobTitle, "موردنظر")} در این نسخه ثبت نشده است.`,
    why: "انتساب باید به شغل‌های تعریف‌شده در همین نسخه اشاره کند.",
    how: "شغل را در پیش‌نویس اضافه کنید یا انتساب را به شغل موجود تغییر دهید.",
    where: "مشاغل یا انتساب کارکنان",
    steps: ["jobs", "assignments"],
  },
  JOB_ASSIGNMENT_ON_INACTIVE_SNAPSHOT: {
    title: "انتساب به شغل غیرفعال در نسخه",
    buildWhat: (c) =>
      `${c.employeeName ? `${c.employeeName} ` : ""}شغل فعال ${quoteEntity(c.jobTitle, "")} دارد که در این نسخه غیرفعال است.`,
    why: "انتساب فعال به شغل غیرفعال مجاز نیست.",
    how: "انتساب شغلی را پایان دهید یا وضعیت شغل را در پیش‌نویس اصلاح کنید.",
    where: "انتساب کارکنان یا مشاغل",
    steps: ["assignments", "jobs"],
  },
  JOB_INACTIVE_IN_SNAPSHOT: {
    title: "شغل غیرفعال با انتساب فعال",
    buildWhat: (c) =>
      `شغل ${quoteEntity(c.jobTitle, "موردنظر")} غیرفعال است اما انتساب شغلی فعال وجود دارد.`,
    why: "برای انتشار، انتساب و وضعیت شغل باید هم‌تراز باشند.",
    how: "انتساب را پایان دهید یا شغل را در پیش‌نویس فعال کنید.",
    where: "انتساب کارکنان یا مشاغل",
    steps: ["assignments", "jobs"],
  },
  JOB_NOT_ACTIVE_IN_SNAPSHOT: {
    title: "انتساب شغلی با نسخه سازگار نیست",
    buildWhat: (c) =>
      `انتساب شغلی فعال با شغل ${quoteEntity(c.jobTitle, "موردنظر")} در این نسخه سازگار نیست.`,
    why: "نسخه باید قبل از انتشار از نظر انتساب‌های شغلی معتبر باشد.",
    how: "انتساب شغلی را در پیش‌نویس اصلاح کنید.",
    where: "انتساب کارکنان",
    steps: ["assignments"],
  },
  SNAPSHOT_ASSIGNMENT_UNKNOWN_POSITION: {
    title: "انتساب به پست نامعتبر در نسخه",
    buildWhat: () => "یکی از انتساب‌های ثبت‌شده به پستی اشاره می‌کند که در این نسخه وجود ندارد.",
    why: "ارجاع شکسته در نسخه مانع انتشار است.",
    how: "انتساب را حذف یا به پست معتبر در پیش‌نویس وصل کنید.",
    where: "انتساب کارکنان",
    steps: ["assignments"],
  },
  DEPARTMENT_HIERARCHY_CYCLE: {
    title: "چرخه در سلسله‌مراتب واحدها",
    buildWhat: () => "در درخت واحدهای سازمانی یک چرخه (حلقه) تشکیل شده است.",
    why: "سلسله‌مراتب واحدها باید درخت باشد و چرخه نداشته باشد.",
    how: "والد واحدها را در پیش‌نویس اصلاح کنید تا چرخه برطرف شود.",
    where: "واحدهای سازمانی",
    steps: ["units"],
  },
  POSITION_MANAGERIAL_CYCLE: {
    title: "چرخه در روابط مدیریتی پست‌ها",
    buildWhat: () => "در روابط مدیریتی بین پست‌ها چرخه وجود دارد.",
    why: "ساختار گزارش‌دهی باید بدون چرخه باشد.",
    how: "روابط مدیریتی یا سلسله پست‌ها را در پیش‌نویس اصلاح کنید.",
    where: "پست‌های سازمانی",
    steps: ["positions"],
  },
  POSITION_MANAGERIAL_PRIMARY_CONFLICT: {
    title: "بیش از یک مدیر مستقیم برای پست",
    buildWhat: () => "برای حداقل یک پست، بیش از یک بالادست مدیریتی اصلی تعریف شده است.",
    why: "هر پست فقط یک مدیر مستقیم اصلی می‌تواند داشته باشد.",
    how: "روابط مدیریتی را طوری تنظیم کنید که فقط یک بالادست اصلی باقی بماند.",
    where: "پست‌های سازمانی",
    steps: ["positions"],
  },
  SNAPSHOT_BROKEN_DEPARTMENT_PARENT: {
    title: "ارجاع والد واحد نامعتبر",
    buildWhat: (c) =>
      `واحد ${quoteEntity(c.departmentName, "موردنظر")} به واحد والدی اشاره می‌کند که در نسخه وجود ندارد.`,
    why: "نسخه ناقص یا ناسازگار قابل انتشار نیست.",
    how: "والد واحد را در پیش‌نویس به واحد معتبر تغییر دهید.",
    where: "واحدهای سازمانی",
    steps: ["units"],
  },
  SNAPSHOT_BROKEN_ORG_LEVEL_REF: {
    title: "رده سازمانی نامعتبر برای واحد",
    buildWhat: () => "حداقل یک واحد به رده سازمانی اشاره می‌کند که در این نسخه وجود ندارد.",
    why: "ارجاع‌های شکسته مانع ثبت رسمی نسخه می‌شوند.",
    how: "رده سازمانی واحدها را در پیش‌نویس اصلاح کنید.",
    where: "واحدهای سازمانی",
    steps: ["units"],
  },
  SNAPSHOT_BROKEN_MANAGER_POSITION: {
    title: "پست مدیر واحد نامعتبر",
    buildWhat: (c) =>
      `واحد ${quoteEntity(c.departmentName, "")} به پست مدیری نامعتبری اشاره می‌کند.`,
    why: "مدیر واحد باید به پست موجود در همین نسخه وصل باشد.",
    how: "پست مدیر واحد را در پیش‌نویس اصلاح کنید.",
    where: "واحدهای سازمانی یا پست‌ها",
    steps: ["units", "positions"],
  },
  MANAGER_POSITION_INACTIVE_IN_SNAPSHOT: {
    title: "پست مدیر واحد غیرفعال است",
    buildWhat: (c) =>
      `پست مدیر واحد ${quoteEntity(c.departmentName, "")} در این نسخه غیرفعال است.`,
    why: "واحد نباید به پست مدیر غیرفعال متکی باشد.",
    how: "پست مدیر را فعال کنید یا پست مدیر دیگری در پیش‌نویس تعیین کنید.",
    where: "واحدهای سازمانی یا پست‌ها",
    steps: ["units", "positions"],
  },
  SNAPSHOT_BROKEN_POSITION_DEPARTMENT: {
    title: "پست به واحد نامعتبر متصل است",
    buildWhat: (c) =>
      `پست ${quoteEntity(c.positionTitle, "موردنظر")} به واحدی اشاره می‌کند که در نسخه وجود ندارد.`,
    why: "هر پست باید به واحد معتبر در همین نسخه تعلق داشته باشد.",
    how: "واحد پست را در پیش‌نویس اصلاح کنید.",
    where: "پست‌های سازمانی",
    steps: ["positions"],
  },
  SNAPSHOT_BROKEN_RELATION_PARENT: {
    title: "رابطه مدیریتی — پست والد نامعتبر",
    buildWhat: () => "یک رابطه مدیریتی به پست والدی اشاره می‌کند که در نسخه نیست.",
    why: "روابط باید فقط بین پست‌های موجود در نسخه باشند.",
    how: "رابطه مدیریتی را در پیش‌نویس اصلاح یا حذف کنید.",
    where: "پست‌های سازمانی",
    steps: ["positions"],
  },
  SNAPSHOT_BROKEN_RELATION_CHILD: {
    title: "رابطه مدیریتی — پست فرزند نامعتبر",
    buildWhat: () => "یک رابطه مدیریتی به پست فرزندی اشاره می‌کند که در نسخه نیست.",
    why: "روابط شکسته نسخه را غیرقابل انتشار می‌کنند.",
    how: "رابطه را در پیش‌نویس اصلاح کنید.",
    where: "پست‌های سازمانی",
    steps: ["positions"],
  },
  SNAPSHOT_ENTITY_WRONG_COMPANY: {
    title: "داده ناسازگار با شرکت",
    buildWhat: () => "بخشی از محتوای نسخه به شناسه‌های متعلق به شرکت دیگری اشاره می‌کند.",
    why: "این وضعیت امنیتی/داده‌ای است و باید توسط پشتیبانی بررسی شود.",
    how: "با پشتیبانی سیستم تماس بگیرید؛ این مورد از طریق ویرایش عادی پیش‌نویس قابل حل نیست.",
    where: "—",
    steps: [],
  },
  POSITION_DEPARTMENT_WILL_CHANGE: {
    title: "تغییر واحد پست پس از عملیاتی‌سازی",
    buildWhat: (c) =>
      `واحد پست ${quoteEntity(c.positionTitle, "")} پس از عملیاتی‌سازی با نسخه جدید عوض می‌شود.`,
    why: "این هشدار است؛ انتشار ممکن است مجاز باشد اما گزارش‌دهی سازمانی تحت‌تأثیر قرار می‌گیرد.",
    how: "از صحت واحد پست در پیش‌نویس اطمینان بگیرید؛ انتساب افراد خودکار جابه‌جا نمی‌شود.",
    where: "پست‌های سازمانی",
    steps: ["positions"],
  },
  POSITION_JOB_LINK_NOT_IN_SNAPSHOT: {
    title: "ارتباط پست و شغل با نسخه هم‌خوان نیست",
    buildWhat: () =>
      "ارتباط ساختاری میان پست و شغل در ساختار عملیاتی با آنچه در این نسخه ثبت شده فرق دارد.",
    why: "پیش از عملیاتی‌سازی بهتر است انتساب‌ها و ساختار هم‌تراز شوند.",
    how: "انتساب کارکنان را با پست و شغل در پیش‌نویس هم‌راستا کنید.",
    where: "انتساب کارکنان",
    steps: ["assignments"],
  },
  LIVE_POSITION_WILL_DEACTIVATE: {
    title: "غیرفعال شدن پست‌های عملیاتی",
    buildWhat: () =>
      "برخی پست‌های فعال در ساختار عملیاتی در این نسخه نیستند و پس از عملیاتی‌سازی غیرفعال می‌شوند.",
    why: "هشدار برنامه‌ریزی؛ ممکن است بر انتساب‌های جاری اثر بگذارد.",
    how: "پست‌های موردنظر و انتساب‌ها را قبل از عملیاتی‌سازی مرور کنید.",
    where: "پست‌ها و انتساب‌ها",
    steps: ["positions", "assignments"],
  },
  LIVE_DERIVED_LINK_NOT_IN_SNAPSHOT_ASSIGNMENTS: {
    title: "پیوند پست–شغل مشتق‌شده ناهماهنگ",
    buildWhat: () => "پیوند میان پست و شغل با انتساب‌های ثبت‌شده در نسخه کاملاً هم‌خوان نیست.",
    why: "برای جلوگیری از ناسازگاری بعد از عملیاتی‌سازی بهتر است پیش از انتشار اصلاح شود.",
    how: "انتساب‌های کارکنان را در پیش‌نویس بررسی و اصلاح کنید.",
    where: "انتساب کارکنان",
    steps: ["assignments"],
  },
};

function sanitizeLegacyMessage(message: string | undefined | null): string {
  if (!message || !String(message).trim()) {
    return "جزئیات این مورد در گزارش سیستم ثبت نشده است.";
  }
  return String(message)
    .replace(/\bPRIMARY\b/g, "اصلی")
    .replace(/\bSnapshot\b/gi, "نسخه ثبت‌شده")
    .replace(/\bLive\b/gi, "ساختار عملیاتی")
    .replace(/\bdecree\b/gi, "مصوبه")
    .replace(/\bApply\b/g, "اعمال")
    .replace(/position_job_requirements/g, "ارتباط ساختاری پست و شغل")
    .replace(/\bDB\b/g, "سیستم")
    .replace(/\bFK\b/g, "ارجاع تاریخی");
}

export function presentOrgStructureConflict(
  conflict: PublishPreflightConflict,
  ctx: VersionConflictEditability,
): ConflictPresentation {
  const editable = ctx.versionStatus === "PROPOSED";
  const spec = KIND_SPECS[conflict.kind];
  const locked = lockedNote(ctx);

  if (!spec) {
    return {
      title: "مشکل مانع انتشار",
      whatHappened: sanitizeLegacyMessage(conflict.message),
      whyItMatters: "تا این مورد برطرف نشود، ادامهٔ این مرحله از گردش کار مجاز نیست.",
      howToFix: "طبق توضیح بالا در پیش‌نویس یا با ایجاد نسخه پیشنهادی جدید اقدام کنید.",
      whereToFix: "طراحی ساختار یا انتساب کارکنان",
      lockedVersionNote: locked,
      navigation: editable
        ? navDraft("assignments", true)
        : ctx.hideCorrectionNavigation
          ? null
          : navCreateFromVersion(ctx.canCreateVersion),
      secondaryNavigation: null,
    };
  }

  const primaryStep = spec.steps[0];
  const secondaryStep = spec.steps[1];

  let navigation: ConflictNavigationAction | null = null;
  let secondaryNavigation: ConflictNavigationAction | null = null;

  if (editable && primaryStep && !spec.prefersPersonnel) {
    navigation = navDraft(primaryStep, true);
    if (secondaryStep) {
      secondaryNavigation = navDraft(secondaryStep, true);
    }
  } else if (!editable && ctx.canReturnForCorrection && !ctx.hideCorrectionNavigation) {
    navigation = {
      type: "return-for-correction",
      label: "بازگرداندن برای اصلاح",
    };
  } else if (
    !editable &&
    ctx.canCreateVersion &&
    !ctx.hideCorrectionNavigation &&
    spec.steps.length > 0
  ) {
    navigation = navCreateFromVersion(true);
  }

  return {
    title: spec.title,
    whatHappened: spec.buildWhat(conflict),
    whyItMatters: spec.why,
    howToFix: spec.how,
    whereToFix: spec.where,
    lockedVersionNote: locked,
    navigation,
    secondaryNavigation,
  };
}

export function userFacingApplyPlanScope(raw: string | undefined): string | null {
  if (!raw?.trim()) {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.includes("position_job_requirements")) {
    return "ارتباط ساختاری پست و شغل فقط برای جفت‌های موجود در نسخه ثبت‌شده مدیریت می‌شود.";
  }
  if (trimmed.includes("Apply") || trimmed.includes("فعال‌سازی")) {
    return "برآورد تغییرات با تاریخ امروز انجام می‌شود؛ این همان مبنای عملیاتی‌سازی است.";
  }
  if (trimmed.includes("decree") || trimmed.includes("متادیتا")) {
    return "تاریخ مصوبه فقط در مشخصات رسمی نسخه ثبت می‌شود و با تاریخ اجرای عملیاتی متفاوت است.";
  }
  return sanitizeLegacyMessage(trimmed);
}

export function userFacingPolicyNote(note: string | undefined): string | null {
  if (!note?.trim()) {
    return null;
  }
  if (note.includes("position_job_requirements")) {
    return "سطوح یا پیوندهای قدیمی در پرونده تاریخی حفظ می‌شوند و به‌صورت خودکار حذف نمی‌شوند.";
  }
  if (note.includes("Snapshot") || note.includes("orphaned")) {
    return "مواردی که در این نسخه نیستند در پرونده تاریخی باقی می‌مانند.";
  }
  return sanitizeLegacyMessage(note);
}