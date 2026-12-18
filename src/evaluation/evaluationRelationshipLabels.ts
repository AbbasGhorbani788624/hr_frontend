import type { EvaluationCycleStatus } from "./api";

export const evaluationCycleStatusLabels: Record<EvaluationCycleStatus, string> =
  {
    DRAFT: "پیش‌نویس",
    ACTIVE: "فعال",
    COMPLETED: "تکمیل‌شده",
  };

export const evaluationRelationshipLabels: Record<string, string> = {
  TOP_DOWN: "از بالا به پایین",
  BOTTOM_UP: "از پایین به بالا",
  PEER: "همکار",
  INTERNAL_CUSTOMER: "مشتری داخلی",
  EXTERNAL_CUSTOMER: "مشتری خارجی",
};
