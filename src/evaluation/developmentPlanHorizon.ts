import type { DevelopmentHorizon } from "./developmentPlanApi";

/** Mirrors backend evaluation-development-plan.horizon.js */
export const HORIZON_DAY_BOUNDS: Record<
  DevelopmentHorizon,
  { minDays: number; maxDays: number }
> = {
  ONE_MONTH: { minDays: 1, maxDays: 30 },
  ONE_TO_THREE_MONTHS: { minDays: 31, maxDays: 90 },
  THREE_TO_SIX_MONTHS: { minDays: 91, maxDays: 180 },
  SIX_TO_TWELVE_MONTHS: { minDays: 181, maxDays: 365 },
  TWELVE_TO_TWENTY_FOUR_MONTHS: { minDays: 366, maxDays: 730 },
};

export const addCalendarDaysIso = (isoDate: string, days: number) => {
  const base = new Date(`${isoDate.slice(0, 10)}T12:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
};