import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type { UnifiedCompetencyLevel } from "./unifiedCompetencyTypes";

export function formatLevelCell(level: UnifiedCompetencyLevel | null): string {
  if (!level || level.rank == null) {
    return "ثبت نشده";
  }
  const rank = toFarsiNumber(String(level.rank));
  return level.title ? `${rank} — ${level.title}` : rank;
}

export function formatGap(
  gap: number | null | undefined,
  label: string,
): string | null {
  if (gap == null) {
    return null;
  }
  if (gap === 0) {
    return `${label}: مطابق انتظار`;
  }
  const magnitude = toFarsiNumber(String(Math.abs(gap)));
  if (gap < 0) {
    return `${label}: ${magnitude} رتبه کمتر از انتظار`;
  }
  return `${label}: ${magnitude} رتبه بیشتر از انتظار`;
}