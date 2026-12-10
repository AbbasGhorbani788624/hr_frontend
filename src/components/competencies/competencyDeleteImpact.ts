import axios from "axios";

export type CompetencyDependencyCategory =
  | "RESOLVABLE"
  | "REVIEW_REQUIRED"
  | "PROTECTED_HISTORICAL";

export type CompetencyDependencyItem = {
  id: string;
  type: string;
  category: CompetencyDependencyCategory;
  title: string;
  ownerLabel: string;
  ownerId: string | null;
  status: string | null;
  statusLabel: string | null;
  canResolve: boolean;
  resolveAction: string | null;
  managePath: string | null;
  managePathLabel: string | null;
  protectedReason: string | null;
};

export type CompetencyDeleteImpact = {
  competencyId: string;
  competencyName: string;
  canDelete: boolean;
  dependencies: CompetencyDependencyItem[];
  categorySummary: Record<
    CompetencyDependencyCategory,
    { count: number; label: string }
  >;
};

const CATEGORY_ORDER: CompetencyDependencyCategory[] = [
  "RESOLVABLE",
  "REVIEW_REQUIRED",
  "PROTECTED_HISTORICAL",
];

export const dependencyCategoryOrder = CATEGORY_ORDER;

export const dependencyCategoryHints: Record<
  CompetencyDependencyCategory,
  string
> = {
  RESOLVABLE:
    "این موارد را می‌توانید از محل اصلی (انتظارات، ساختار و …) حذف کنید. پس از حذف و اعمال نسخهٔ جدید، خطوط «جایگزین‌شده» تاریخی مانع حذف از بانک نیستند.",
  REVIEW_REQUIRED:
    "داده‌های عملیاتی هستند؛ قبل از حذف دائمی شایستگی، وضعیت کارمند یا برنامه را با منابع انسانی هماهنگ کنید.",
  PROTECTED_HISTORICAL:
    "سوابق ارزیابی و عملکرد برای گزارش و ممیزی حفظ می‌شوند؛ حذف خودکار آن‌ها از این صفحه انجام نمی‌شود.",
};

type ApiErrorBody = {
  canDelete?: boolean;
  dependencies?: CompetencyDependencyItem[];
  categorySummary?: CompetencyDeleteImpact["categorySummary"];
};

export function impactFromDeleteError(
  error: unknown,
): CompetencyDeleteImpact | null {
  if (!axios.isAxiosError<ApiErrorBody>(error)) return null;
  const body = error.response?.data;
  if (!body?.dependencies?.length && body?.canDelete !== false) return null;
  if (!body.dependencies) return null;
  return {
    competencyId: "",
    competencyName: "",
    canDelete: body.canDelete ?? false,
    dependencies: body.dependencies,
    categorySummary: body.categorySummary ?? {
      RESOLVABLE: { count: 0, label: "قابل رفع" },
      REVIEW_REQUIRED: { count: 0, label: "نیازمند بررسی" },
      PROTECTED_HISTORICAL: { count: 0, label: "تاریخی و محافظت‌شده" },
    },
  };
}