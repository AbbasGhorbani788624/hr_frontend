import type { OrgStructureVersionMeta } from "./orgStructureVersionTypes";
import { orgStructureVersionStatusLabel } from "./orgStructureVersionLabels";
import { toFarsiNumber } from "../utils/TofarsiNumber";

export type OrgStructureVersionStatusHistoryItem = {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  changedAt: string;
  note: string | null;
  metadata: Record<string, unknown> | null;
  changedById: string;
  actorName: string | null;
};

export type OrgStructureOperationalActivationItem = {
  id: string;
  changedAt: string;
  actorName: string | null;
  activatedVersionId?: string;
  operationType?: string;
  structuralEffectiveFrom?: string | null;
  skippedApply?: boolean;
  note?: string | null;
  preflightWarnings?: { message?: string }[];
};

export type VersionTimelineEvent = {
  id: string;
  at: string;
  kind: string;
  title: string;
  actorName: string | null;
  outcome: string;
  details: string[];
};

const operationalTypeLabel: Record<string, string> = {
  INITIAL: "اولین عملیاتی‌سازی",
  SWITCH: "تعویض ساختار عملیاتی",
  ROLLBACK: "بازگشت به نسخه عملیاتی قبلی",
  REAPPLY: "بازاعمال Snapshot",
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function formatOperationalOutcome(item: OrgStructureOperationalActivationItem): string {
  if (item.skippedApply) {
    return "بدون اعمال مجدد روی جداول (نسخه از قبل عملیاتی بود)";
  }
  const type = item.operationType ? operationalTypeLabel[item.operationType] : null;
  return type ? `انجام شد — ${type}` : "انجام شد";
}

function pushStatusHistoryEvent(
  events: VersionTimelineEvent[],
  row: OrgStructureVersionStatusHistoryItem,
  version: OrgStructureVersionMeta,
  baseVersionNumber: number | null,
) {
  const meta = asRecord(row.metadata);
  const actor = row.actorName;

  if (meta?.kind === "OPERATIONAL_ACTIVATION") {
    const opType = typeof meta.operationType === "string" ? meta.operationType : "";
    const skippedApply = Boolean(meta.skippedApply);
  const isReapply = opType === "REAPPLY";
    events.push({
      id: row.id,
      at: row.changedAt,
      kind: isReapply ? "reapply" : "operational",
      title: isReapply ? "بازاعمال Snapshot عملیاتی" : "عملیاتی‌سازی ساختار",
      actorName: actor,
      outcome: skippedApply
        ? "بدون Apply ساختاری"
        : operationalTypeLabel[opType] ?? "انجام شد",
      details: [
        row.note,
        meta.structuralEffectiveFrom
          ? `تاریخ اجرای ساختاری: ${String(meta.structuralEffectiveFrom)}`
          : null,
        Array.isArray(meta.preflightWarnings) && meta.preflightWarnings.length > 0
          ? `${meta.preflightWarnings.length} هشدار پیش از اعمال`
          : null,
      ].filter((line): line is string => Boolean(line)),
    });
    return;
  }

  if (row.fromStatus === null && row.toStatus === "PROPOSED") {
    const source = meta?.source;
    const fromBase = source === "BASE_VERSION";
    events.push({
      id: row.id,
      at: row.changedAt,
      kind: fromBase ? "restore" : "registered",
      title: fromBase ? "ایجاد نسخه پیشنهادی از بازیابی" : "ثبت نسخه ساختار",
      actorName: actor ?? version.createdByName,
      outcome: "نسخه پیشنهادی",
      details: [
        fromBase && baseVersionNumber != null
          ? `مبنا: نسخه ${toFarsiNumber(String(baseVersionNumber))}`
          : fromBase
            ? "ایجاد از نسخهٔ مبنا"
            : "ثبت از وضعیت جاری سازمان",
      ],
    });
    return;
  }

  if (
    row.fromStatus === "APPROVED" &&
    row.toStatus === "PROPOSED" &&
    meta?.eventType === "RETURNED_FOR_CORRECTION"
  ) {
    events.push({
      id: row.id,
      at: row.changedAt,
      kind: "correction",
      title: "بازگرداندن برای اصلاح",
      actorName: actor,
      outcome: "پیشنهادی — در انتظار تأیید مجدد",
      details: [
        row.note,
        meta.correctionReason ? `دلیل: ${String(meta.correctionReason)}` : null,
        meta.invalidatedApproval?.approvedAt
          ? `تأیید قبلی (ابطال‌شده): ${String(meta.invalidatedApproval.approvedAt).slice(0, 10)}`
          : null,
      ].filter((line): line is string => Boolean(line)),
    });
    return;
  }

  if (row.fromStatus === "PROPOSED" && row.toStatus === "APPROVED") {
    events.push({
      id: row.id,
      at: row.changedAt,
      kind: "approved",
      title: "تصویب نسخه",
      actorName: actor ?? version.approvedByName,
      outcome: orgStructureVersionStatusLabel.APPROVED,
      details: [
        row.note,
        meta?.effectiveFrom ? `تاریخ مصوبه: ${String(meta.effectiveFrom)}` : null,
        meta?.resolutionReference
          ? `مرجع مصوبه: ${String(meta.resolutionReference)}`
          : version.resolutionReference
            ? `مرجع مصوبه: ${version.resolutionReference}`
            : null,
      ].filter((line): line is string => Boolean(line)),
    });
    return;
  }

  if (row.fromStatus === "APPROVED" && row.toStatus === "PUBLISHED") {
    const supersededCount = Array.isArray(meta?.supersededVersionIds)
      ? meta.supersededVersionIds.length
      : 0;
    events.push({
      id: row.id,
      at: row.changedAt,
      kind: "published",
      title: "انتشار رسمی",
      actorName: actor,
      outcome: orgStructureVersionStatusLabel.PUBLISHED,
      details: [
        meta?.effectiveFrom ? `تاریخ مصوبه: ${String(meta.effectiveFrom)}` : null,
        supersededCount > 0
          ? `${supersededCount} نسخه منتشرشده قبلی جایگزین شد`
          : null,
      ].filter((line): line is string => Boolean(line)),
    });
    return;
  }

  if (row.fromStatus === "PUBLISHED" && row.toStatus === "SUPERSEDED") {
    events.push({
      id: row.id,
      at: row.changedAt,
      kind: "superseded",
      title: "جایگزین شدن با نسخه رسمی جدید",
      actorName: actor,
      outcome: orgStructureVersionStatusLabel.SUPERSEDED,
      details: [
        row.note,
        meta?.validTo ? `پایان اعتبار رسمی: ${String(meta.validTo)}` : null,
      ].filter((line): line is string => Boolean(line)),
    });
    return;
  }

  events.push({
    id: row.id,
    at: row.changedAt,
    kind: "status",
    title: "تغییر وضعیت",
    actorName: actor,
    outcome:
      orgStructureVersionStatusLabel[row.toStatus] ?? row.toStatus,
    details: row.note ? [row.note] : [],
  });
}

export function buildOrgStructureVersionTimeline({
  version,
  statusHistory,
  operationalForVersion = [],
  baseVersionNumber,
}: {
  version: OrgStructureVersionMeta;
  statusHistory: OrgStructureVersionStatusHistoryItem[];
  operationalForVersion?: OrgStructureOperationalActivationItem[];
  baseVersionNumber?: number | null;
}): VersionTimelineEvent[] {
  const events: VersionTimelineEvent[] = [];
  const baseNum = baseVersionNumber ?? null;

  for (const row of statusHistory) {
    pushStatusHistoryEvent(events, row, version, baseNum);
  }

  const historyIds = new Set(statusHistory.map((r) => r.id));
  for (const item of operationalForVersion) {
    if (historyIds.has(item.id)) {
      continue;
    }
    events.push({
      id: item.id,
      at: item.changedAt,
      kind: item.operationType === "REAPPLY" ? "reapply" : "operational",
      title:
        item.operationType === "REAPPLY"
          ? "بازاعمال Snapshot عملیاتی"
          : "عملیاتی‌سازی ساختار",
      actorName: item.actorName,
      outcome: formatOperationalOutcome(item),
      details: [
        item.note ?? null,
        item.structuralEffectiveFrom
          ? `تاریخ اجرای ساختاری: ${item.structuralEffectiveFrom}`
          : null,
        item.preflightWarnings?.length
          ? `${item.preflightWarnings.length} هشدار پیش از اعمال`
          : null,
      ].filter((line): line is string => Boolean(line)),
    });
  }

  if (!statusHistory.some((r) => r.fromStatus === null && r.toStatus === "PROPOSED")) {
    events.push({
      id: `created-${version.id}`,
      at: version.createdAt,
      kind: version.source === "BASE_VERSION" ? "restore" : "registered",
      title:
        version.source === "BASE_VERSION"
          ? "ایجاد نسخه پیشنهادی از بازیابی"
          : "ثبت نسخه ساختار",
      actorName: version.createdByName,
      outcome: "نسخه پیشنهادی",
      details: [],
    });
  }

  return events.sort((a, b) => a.at.localeCompare(b.at));
}