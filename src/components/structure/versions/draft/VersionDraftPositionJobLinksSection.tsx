import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../../../lib/api";
import {
  deleteDraftPositionJobLink,
  upsertDraftPositionJobLink,
} from "../../../../lib/orgStructureVersionDraftApi";
import type { OrgStructureVersionContent } from "../../../../lib/orgStructureVersionTypes";
import { calendarTodayIso } from "../../../../utils/calendarToday";
import { Button } from "../../../ui/Button";
import { formatPersianDate } from "../../../../utils/persianDate";
import type { DraftPosition } from "./versionDraftEditorUtils";

type LinkRow = OrgStructureVersionContent["positionJobLinks"][0];
type DraftJob = OrgStructureVersionContent["jobs"][0];

export function VersionDraftPositionJobLinksSection({
  companyId,
  versionId,
  positions,
  jobs,
  links,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  positions: DraftPosition[];
  jobs: DraftJob[];
  links: LinkRow[];
  onMutated: () => Promise<void>;
}) {
  const defaultFrom = calendarTodayIso();
  const [positionId, setPositionId] = useState("");
  const [addJobId, setAddJobId] = useState("");
  const [validFrom, setValidFrom] = useState(defaultFrom);
  const [validTo, setValidTo] = useState("");

  const linksForPosition = useMemo(() => {
    if (!positionId) {
      return [];
    }
    return links.filter((l) => l.positionEntityId === positionId);
  }, [links, positionId]);

  const upsertMutation = useMutation({
    mutationFn: (body: {
      positionEntityId: string;
      jobEntityId: string;
      validFrom: string;
      validTo: string | null;
    }) => upsertDraftPositionJobLink(companyId, versionId, body),
    onSuccess: async () => {
      setAddJobId("");
      await onMutated();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (pair: { positionEntityId: string; jobEntityId: string }) =>
      deleteDraftPositionJobLink(
        companyId,
        versionId,
        pair.positionEntityId,
        pair.jobEntityId,
      ),
    onSuccess: onMutated,
  });

  const addOrUpdateLink = () => {
    if (!positionId || !addJobId || upsertMutation.isPending) {
      return;
    }
    upsertMutation.mutate({
      positionEntityId: positionId,
      jobEntityId: addJobId,
      validFrom: validFrom || defaultFrom,
      validTo: validTo.trim() || null,
    });
  };

  const startEditLink = (link: LinkRow) => {
    setAddJobId(link.jobEntityId);
    setValidFrom(link.validFrom);
    setValidTo(link.validTo ?? "");
  };

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <h3 className="font-bold text-text-primary">نیازمندی پست–شغل (ساختاری)</h3>
      <p className="text-xs text-text-secondary">
        در Snapshot هر جفت پست–شغل یک ردیف است (Model A — وضعیت موردنظر، نه آرشیو بازه‌های Live).
        تاریخ‌ها در نسخه ذخیره می‌شوند؛ تاریخچه عملیاتی روی Live می‌ماند.
      </p>

      <label className="block text-sm">
        پست
        <select
          className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          value={positionId}
          onChange={(e) => {
            setPositionId(e.target.value);
            setAddJobId("");
            setValidFrom(defaultFrom);
            setValidTo("");
          }}
        >
          <option value="">انتخاب پست…</option>
          {positions.map((p) => (
            <option key={p.entityId} value={p.entityId}>
              {p.title}
              {p.departmentName ? ` · ${p.departmentName}` : ""}
            </option>
          ))}
        </select>
      </label>

      {positionId ? (
        <>
          <ul className="divide-y divide-border rounded-xl border border-border text-sm">
            {linksForPosition.length === 0 ? (
              <li className="px-3 py-3 text-text-secondary">
                برای این پست شغل ساختاری ثبت نشده است.
              </li>
            ) : (
              linksForPosition.map((link) => (
                <li
                  key={`${link.positionEntityId}-${link.jobEntityId}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <span>
                    <span className="font-medium text-text-primary">{link.jobTitle}</span>
                    <span className="mr-2 text-xs text-text-secondary">
                      از {formatPersianDate(link.validFrom)}
                      {link.validTo ? ` تا ${formatPersianDate(link.validTo)}` : " · باز"}
                    </span>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="text-xs font-semibold text-primary"
                      onClick={() => startEditLink(link)}
                    >
                      ویرایش (upsert)
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-danger"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (window.confirm(`پیوند با «${link.jobTitle}» حذف شود؟`)) {
                          deleteMutation.mutate({
                            positionEntityId: link.positionEntityId,
                            jobEntityId: link.jobEntityId,
                          });
                        }
                      }}
                    >
                      حذف
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>

          <div className="space-y-2 rounded-xl border border-dashed border-border bg-background/40 p-3">
            <p className="text-xs font-semibold text-text-secondary">
              افزودن یا به‌روزرسانی نیازمندی
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
                value={addJobId}
                onChange={(e) => setAddJobId(e.target.value)}
              >
                <option value="">انتخاب شغل…</option>
                {jobs.map((j) => (
                  <option key={j.entityId} value={j.entityId}>
                    {j.title}
                    {j.code ? ` (${j.code})` : ""}
                  </option>
                ))}
              </select>
              <label className="text-sm">
                تاریخ شروع نیازمندی
                <input
                  type="date"
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  value={validFrom}
                  onChange={(e) => setValidFrom(e.target.value)}
                />
              </label>
              <label className="text-sm">
                تاریخ پایان (اختیاری)
                <input
                  type="date"
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  value={validTo}
                  onChange={(e) => setValidTo(e.target.value)}
                />
              </label>
            </div>
            <Button
              type="button"
              variant="primary"
              disabled={!addJobId || upsertMutation.isPending}
              onClick={addOrUpdateLink}
            >
              {upsertMutation.isPending ? "در حال ذخیره…" : "ذخیره پیوند (upsert)"}
            </Button>
            {upsertMutation.isError ? (
              <p className="text-xs text-danger">
                {getApiErrorMessage(upsertMutation.error, "ذخیره پیوند ناموفق بود.")}
              </p>
            ) : null}
          </div>
        </>
      ) : null}

      {deleteMutation.isError ? (
        <p className="text-xs text-danger">
          {getApiErrorMessage(deleteMutation.error, "حذف پیوند ناموفق بود.")}
        </p>
      ) : null}
    </section>
  );
}
