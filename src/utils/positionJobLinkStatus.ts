import { toWesternDigits } from "./TofarsiNumber";

export const POSITION_JOB_LINK_STATUS = {
  ACTIVE: "ACTIVE",
  EXPIRED: "EXPIRED",
  SCHEDULED: "SCHEDULED",
} as const;

export type PositionJobLinkStatus =
  (typeof POSITION_JOB_LINK_STATUS)[keyof typeof POSITION_JOB_LINK_STATUS];

export const POSITION_JOB_LINK_STATUS_LABELS: Record<
  PositionJobLinkStatus,
  string
> = {
  ACTIVE: "فعال",
  EXPIRED: "پایان‌یافته",
  SCHEDULED: "برنامه‌ریزی‌شده",
};

/** هم‌تراز با بک‌اند: validFrom شامل، validTo انحصاری. */
export function resolvePositionJobLinkStatus(
  row: { validFrom: string; validTo: string | null },
  asOfDate: string,
): PositionJobLinkStatus {
  const asOf = toWesternDigits(asOfDate).slice(0, 10);
  const start = toWesternDigits(row.validFrom).slice(0, 10);
  const end = row.validTo
    ? toWesternDigits(row.validTo).slice(0, 10)
    : null;

  if (start > asOf) {
    return POSITION_JOB_LINK_STATUS.SCHEDULED;
  }
  if (end != null && end <= asOf) {
    return POSITION_JOB_LINK_STATUS.EXPIRED;
  }
  return POSITION_JOB_LINK_STATUS.ACTIVE;
}

/** فقط وقتی امروز داخل بازه است می‌توان «پایان اعتبار» زد. */
export function canEndPositionJobLinkValidity(
  row: { validFrom: string; validTo: string | null },
  asOfDate: string,
) {
  if (
    resolvePositionJobLinkStatus(row, asOfDate) !==
    POSITION_JOB_LINK_STATUS.ACTIVE
  ) {
    return false;
  }
  const asOf = toWesternDigits(asOfDate).slice(0, 10);
  const end = row.validTo ? toWesternDigits(row.validTo).slice(0, 10) : null;
  if (end != null && end <= asOf) {
    return false;
  }
  return true;
}

export function statusBadgeClassName(status: PositionJobLinkStatus): string {
  switch (status) {
    case POSITION_JOB_LINK_STATUS.ACTIVE:
      return "bg-success/10 text-success";
    case POSITION_JOB_LINK_STATUS.EXPIRED:
      return "bg-warning/10 text-warning";
    case POSITION_JOB_LINK_STATUS.SCHEDULED:
      return "bg-primary/10 text-primary";
    default:
      return "bg-background text-text-secondary";
  }
}