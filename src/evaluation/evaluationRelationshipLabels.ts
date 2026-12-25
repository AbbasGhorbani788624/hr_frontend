import type { EvaluationCycleStatus } from "./api";

export const evaluationCycleStatusLabels: Record<EvaluationCycleStatus, string> =
  {
    DRAFT: "پیش‌نویس",
    ACTIVE: "فعال",
    COMPLETED: "پایان دوره",
  };

export const evaluationRelationshipLabels: Record<string, string> = {
  TOP_DOWN: "ارزیابی توسط مدیر",
  BOTTOM_UP: "ارزیابی توسط کارکنان",
  PEER: "همکار",
  INTERNAL_CUSTOMER: "مشتری داخلی",
  EXTERNAL_CUSTOMER: "مشتری خارجی",
};
