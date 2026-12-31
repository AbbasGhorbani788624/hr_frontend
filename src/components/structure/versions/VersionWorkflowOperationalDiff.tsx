import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../../lib/api";
import { summarizeVersionCompareForWorkflow } from "../../../lib/versionCompareSummary";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import {
  VersionDiffDisplay,
  type VersionCompareResult,
} from "./VersionDiffDisplay";

export function VersionWorkflowOperationalDiff({
  companyId,
  draftVersionId,
  draftVersionNumber,
  draftTitle,
  operationalVersionId,
  operationalVersionNumber,
  operationalTitle,
  enabled,
  onViewDraftSnapshot,
}: {
  companyId: string;
  draftVersionId: string;
  draftVersionNumber: number;
  draftTitle: string;
  operationalVersionId: string | null;
  operationalVersionNumber: number | null;
  operationalTitle: string | null;
  enabled: boolean;
  onViewDraftSnapshot?: () => void;
}) {
  const [showFullDiff, setShowFullDiff] = useState(false);

  const sameAsOperational =
    operationalVersionId != null && operationalVersionId === draftVersionId;

  const compareQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "org-structure-workflow-compare",
      operationalVersionId,
      draftVersionId,
    ],
    enabled:
      enabled &&
      Boolean(operationalVersionId) &&
      !sameAsOperational &&
      operationalVersionId !== draftVersionId,
    queryFn: async () =>
      (
        await api.get<{ success: true; data: VersionCompareResult }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/versions/compare`,
          {
            params: {
              leftVersionId: operationalVersionId!,
              rightVersionId: draftVersionId,
            },
          },
        )
      ).data.data,
  });

  const summary = useMemo(
    () =>
      compareQuery.data
        ? summarizeVersionCompareForWorkflow(compareQuery.data)
        : null,
    [compareQuery.data],
  );

  if (!enabled) {
    return null;
  }

  if (!operationalVersionId) {
    return (
      <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-text-secondary">
        هنوز نسخه عملیاتی برای شرکت ثبت نشده است؛ مقایسه با ساختار عملیاتی فعلی در دسترس نیست.
      </p>
    );
  }

  if (sameAsOperational) {
    return (
      <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-text-secondary">
        این نسخه همان نسخه عملیاتی جاری شرکت است (نسخه{" "}
        {toFarsiNumber(String(draftVersionNumber))}). تفاوت Snapshot با عملیاتی در این مرحله
        دیده نمی‌شود؛ پس از ویرایش پیش‌نویس، دوباره مقایسه کنید.
      </p>
    );
  }

  return (
    <section className="space-y-2 rounded-lg border border-border/80 bg-background/50 p-3">
      <p className="text-xs font-bold text-text-primary">تغییرات نسبت به ساختار عملیاتی فعلی</p>
      <p className="text-[11px] text-text-secondary">
        مقایسه Snapshot نسخه عملیاتی (
        {operationalVersionNumber != null
          ? toFarsiNumber(String(operationalVersionNumber))
          : "—"}
        {operationalTitle ? ` — ${operationalTitle}` : ""}) با نسخه در حال بررسی (
        {toFarsiNumber(String(draftVersionNumber))} — {draftTitle}).
      </p>

      {compareQuery.isLoading ? (
        <p className="flex items-center gap-2 text-xs text-text-secondary">
          <LoaderCircle className="size-3.5 animate-spin" />
          در حال محاسبه تفاوت‌ها…
        </p>
      ) : null}

      {compareQuery.isError ? (
        <p className="text-xs text-danger">
          {getApiErrorMessage(compareQuery.error, "مقایسه با نسخه عملیاتی ناموفق بود.")}
        </p>
      ) : null}

      {summary && !compareQuery.isLoading ? (
        summary.hasChanges ? (
          <ul className="list-disc pr-5 text-sm text-text-primary">
            {summary.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-text-secondary">
            تفاوتی بین Snapshot این نسخه و نسخه عملیاتی فعلی یافت نشد.
          </p>
        )
      ) : null}

      {compareQuery.data && summary?.hasChanges ? (
        <button
          type="button"
          className="text-xs font-semibold text-primary"
          onClick={() => setShowFullDiff((v) => !v)}
        >
          {showFullDiff ? "پنهان کردن جزئیات مقایسه" : "نمایش جزئیات مقایسه"}
        </button>
      ) : null}

      {showFullDiff && compareQuery.data ? (
        <div className="max-h-96 overflow-y-auto rounded-lg border border-border/60 bg-surface p-2">
          <VersionDiffDisplay
            diff={compareQuery.data}
            newerVersionId={draftVersionId}
            onOpenVersionSnapshot={onViewDraftSnapshot ? () => onViewDraftSnapshot() : undefined}
          />
        </div>
      ) : null}
    </section>
  );
}