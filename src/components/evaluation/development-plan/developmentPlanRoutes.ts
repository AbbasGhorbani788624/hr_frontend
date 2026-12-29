import { participationCartableBackUrl } from "../participation/participationViewPersistence";

export type DevelopmentPlanPageFrom = "participation" | "development-plan-actions";

export const developmentPlanPath = (assignmentId: string) =>
  `/evaluation/participation/assignments/${encodeURIComponent(assignmentId)}/development-plan`;

export const developmentPlanActionPath = (
  assignmentId: string,
  actionId: string,
) =>
  `${developmentPlanPath(assignmentId)}/actions/${encodeURIComponent(actionId)}`;

export function developmentPlanHref(
  assignmentId: string,
  from: DevelopmentPlanPageFrom = "participation",
  actionId?: string,
) {
  const params = new URLSearchParams({ from });
  const base = `${developmentPlanPath(assignmentId)}?${params.toString()}`;
  if (!actionId) {
    return base;
  }
  return `${base}#dev-plan-action-${encodeURIComponent(actionId)}`;
}

export function parseDevelopmentPlanFrom(
  value: string | null,
): DevelopmentPlanPageFrom {
  return value === "development-plan-actions"
    ? "development-plan-actions"
    : "participation";
}

export function developmentPlanBackNavigation(
  from: DevelopmentPlanPageFrom,
  assignmentId?: string,
): { to: string; labelFa: string } {
  if (from === "development-plan-actions") {
    const q = assignmentId
      ? `?assignment=${encodeURIComponent(assignmentId)}`
      : "";
    return {
      to: `/evaluation/participation/development-plan-actions${q}`,
      labelFa: "بازگشت به اقدامات و توصیه‌ها",
    };
  }
  return {
    to: `${participationCartableBackUrl("evaluatee")}?tab=development-plans`,
    labelFa: "بازگشت به برنامه‌های توسعه",
  };
}