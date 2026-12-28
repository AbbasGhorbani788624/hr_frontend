import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../../../lib/api";
import { createDraftJob, deleteDraftJob } from "../../../../lib/orgStructureVersionDraftApi";
import type { OrgStructureVersionContent } from "../../../../lib/orgStructureVersionTypes";
import { Button } from "../../../ui/Button";
import { toFarsiNumber } from "../../../../utils/TofarsiNumber";

type DraftJob = OrgStructureVersionContent["jobs"][0];

export function VersionDraftJobsSection({
  companyId,
  versionId,
  jobs,
  jobFamilies,
  jobLevels,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  jobs: DraftJob[];
  jobFamilies: OrgStructureVersionContent["jobFamilies"];
  jobLevels: OrgStructureVersionContent["jobLevels"];
  onMutated: () => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [familyId, setFamilyId] = useState("");
  const [levelId, setLevelId] = useState("");
  const [parentJobId, setParentJobId] = useState("");
  const [purpose, setPurpose] = useState("");
  const [status, setStatus] = useState("ACTIVE");

  const createMutation = useMutation({
    mutationFn: () =>
      createDraftJob(companyId, versionId, {
        title: title.trim(),
        code: code.trim() || undefined,
        jobFamilyEntityId: familyId || null,
        jobLevelEntityId: levelId || null,
        parentJobEntityId: parentJobId || null,
        purpose: purpose.trim() || null,
        status,
      }),
    onSuccess: async () => {
      setTitle("");
      setCode("");
      setFamilyId("");
      setLevelId("");
      setParentJobId("");
      setPurpose("");
      await onMutated();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (entityId: string) => deleteDraftJob(companyId, versionId, entityId),
    onSuccess: onMutated,
  });

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <h3 className="font-bold text-text-primary">مشاغل (شغل)</h3>
      <p className="text-xs text-text-secondary">
        شغل و پست موجودیت‌های مستقل هستند. در این نسخه{" "}
        <strong className="font-semibold">ویرایش شغل (PATCH) پشتیبانی نمی‌شود</strong>؛ برای تغییر
        مشخصات، شغل را حذف و دوباره ثبت کنید یا نسخه جدید بسازید.
      </p>

      <div className="space-y-2 rounded-xl border border-dashed border-border bg-background/40 p-3">
        <p className="text-xs font-semibold text-text-secondary">افزودن شغل</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <input
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
            placeholder="عنوان شغل *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            placeholder="کد (اختیاری؛ خودکار)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <select
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="ACTIVE">فعال</option>
            <option value="INACTIVE">غیرفعال</option>
          </select>
          <select
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            value={familyId}
            onChange={(e) => setFamilyId(e.target.value)}
          >
            <option value="">بدون خانواده</option>
            {jobFamilies.map((f) => (
              <option key={f.entityId} value={f.entityId}>
                {f.name}
              </option>
            ))}
          </select>
          <select
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            value={levelId}
            onChange={(e) => setLevelId(e.target.value)}
          >
            <option value="">بدون رده</option>
            {jobLevels.map((l) => (
              <option key={l.entityId} value={l.entityId}>
                {l.name}
              </option>
            ))}
          </select>
          <select
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
            value={parentJobId}
            onChange={(e) => setParentJobId(e.target.value)}
          >
            <option value="">بدون شغل والد (سلسله مشاغل)</option>
            {jobs.map((j) => (
              <option key={j.entityId} value={j.entityId}>
                {j.title}
              </option>
            ))}
          </select>
          <textarea
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
            placeholder="هدف / purpose"
            rows={2}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="primary"
          disabled={!title.trim() || createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          ثبت شغل
        </Button>
        {createMutation.isError ? (
          <p className="text-xs text-danger">
            {getApiErrorMessage(createMutation.error, "ایجاد شغل ناموفق بود.")}
          </p>
        ) : null}
      </div>

      <ul className="max-h-72 divide-y divide-border overflow-auto text-sm">
        {jobs.length === 0 ? (
          <li className="py-4 text-text-secondary">شغلی در این نسخه ثبت نشده است.</li>
        ) : (
          jobs.map((j) => (
            <li key={j.entityId} className="flex flex-wrap items-start justify-between gap-2 py-2">
              <div>
                <span className="font-medium text-text-primary">{j.title}</span>
                {j.code ? (
                  <span className="mr-1 text-xs text-text-secondary">کد: {j.code}</span>
                ) : null}
                <p className="mt-1 text-xs text-text-secondary">
                  {j.jobFamilyName ? `خانواده: ${j.jobFamilyName}` : "بدون خانواده"}
                  {j.jobLevelName ? ` · رده: ${j.jobLevelName}` : ""}
                  {" · "}
                  وضعیت: {j.status}
                </p>
                {j.purpose ? <p className="text-xs text-text-secondary">{j.purpose}</p> : null}
              </div>
              <button
                type="button"
                className="text-xs font-semibold text-danger"
                disabled={deleteMutation.isPending}
                onClick={() => {
                  if (window.confirm(`شغل «${j.title}» از این نسخه حذف شود؟`)) {
                    deleteMutation.mutate(j.entityId);
                  }
                }}
              >
                حذف
              </button>
            </li>
          ))
        )}
      </ul>
      <p className="text-[11px] text-text-secondary">
        تعداد مشاغل در Snapshot: {toFarsiNumber(String(jobs.length))}
      </p>
      {deleteMutation.isError ? (
        <p className="text-xs text-danger">
          {getApiErrorMessage(deleteMutation.error, "حذف شغل ناموفق بود.")}
        </p>
      ) : null}
    </section>
  );
}
