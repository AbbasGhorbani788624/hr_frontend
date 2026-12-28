import { useMemo, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "../../../../lib/api";
import {
  createDraftJobFamily,
  createDraftJobLevel,
  deleteDraftJobFamily,
  deleteDraftJobLevel,
} from "../../../../lib/orgStructureVersionDraftApi";
import type { OrgStructureVersionContent } from "../../../../lib/orgStructureVersionTypes";
import { Button } from "../../../ui/Button";
import { toFarsiNumber } from "../../../../utils/TofarsiNumber";

type JobFamily = OrgStructureVersionContent["jobFamilies"][0];
type JobLevel = OrgStructureVersionContent["jobLevels"][0];

export function VersionDraftJobFamiliesLevelsSection({
  companyId,
  versionId,
  jobFamilies,
  jobLevels,
  onMutated,
}: {
  companyId: string;
  versionId: string;
  jobFamilies: JobFamily[];
  jobLevels: JobLevel[];
  onMutated: () => Promise<void>;
}) {
  const [subTab, setSubTab] = useState<"families" | "levels">("families");

  const familyById = useMemo(
    () => new Map(jobFamilies.map((f) => [f.entityId, f])),
    [jobFamilies],
  );

  const [familyName, setFamilyName] = useState("");
  const [familyCode, setFamilyCode] = useState("");
  const [familyParentId, setFamilyParentId] = useState("");
  const [familyDescription, setFamilyDescription] = useState("");

  const [levelName, setLevelName] = useState("");
  const [levelRank, setLevelRank] = useState("1");
  const [levelCode, setLevelCode] = useState("");
  const [levelDescription, setLevelDescription] = useState("");

  const createFamilyMutation = useMutation({
    mutationFn: () =>
      createDraftJobFamily(companyId, versionId, {
        name: familyName.trim(),
        code: familyCode.trim() || null,
        description: familyDescription.trim() || null,
        parentEntityId: familyParentId || null,
        status: "ACTIVE",
      }),
    onSuccess: async () => {
      setFamilyName("");
      setFamilyCode("");
      setFamilyParentId("");
      setFamilyDescription("");
      await onMutated();
    },
  });

  const deleteFamilyMutation = useMutation({
    mutationFn: (entityId: string) => deleteDraftJobFamily(companyId, versionId, entityId),
    onSuccess: onMutated,
  });

  const createLevelMutation = useMutation({
    mutationFn: () =>
      createDraftJobLevel(companyId, versionId, {
        name: levelName.trim(),
        rank: Number(levelRank),
        code: levelCode.trim() || null,
        description: levelDescription.trim() || null,
      }),
    onSuccess: async () => {
      setLevelName("");
      setLevelRank("1");
      setLevelCode("");
      setLevelDescription("");
      await onMutated();
    },
  });

  const deleteLevelMutation = useMutation({
    mutationFn: (entityId: string) => deleteDraftJobLevel(companyId, versionId, entityId),
    onSuccess: onMutated,
  });

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <h3 className="font-bold text-text-primary">خانواده و رده شغلی</h3>
      <div className="flex flex-wrap gap-2">
        <TabButton active={subTab === "families"} onClick={() => setSubTab("families")}>
          خانواده‌ها ({toFarsiNumber(String(jobFamilies.length))})
        </TabButton>
        <TabButton active={subTab === "levels"} onClick={() => setSubTab("levels")}>
          رده‌ها ({toFarsiNumber(String(jobLevels.length))})
        </TabButton>
      </div>

      {subTab === "families" ? (
        <>
          <div className="space-y-2 rounded-xl border border-dashed border-border bg-background/40 p-3">
            <p className="text-xs font-semibold text-text-secondary">افزودن خانواده</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                placeholder="نام خانواده *"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
              />
              <input
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                placeholder="کد"
                value={familyCode}
                onChange={(e) => setFamilyCode(e.target.value)}
              />
              <select
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                value={familyParentId}
                onChange={(e) => setFamilyParentId(e.target.value)}
              >
                <option value="">بدون والد</option>
                {jobFamilies.map((f) => (
                  <option key={f.entityId} value={f.entityId}>
                    {f.name}
                  </option>
                ))}
              </select>
              <input
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm sm:col-span-2"
                placeholder="توضیحات"
                value={familyDescription}
                onChange={(e) => setFamilyDescription(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="primary"
              disabled={!familyName.trim() || createFamilyMutation.isPending}
              onClick={() => createFamilyMutation.mutate()}
            >
              ثبت خانواده
            </Button>
            {createFamilyMutation.isError ? (
              <p className="text-xs text-danger">
                {getApiErrorMessage(createFamilyMutation.error, "ایجاد خانواده ناموفق بود.")}
              </p>
            ) : null}
          </div>

          <ul className="divide-y divide-border text-sm">
            {jobFamilies.length === 0 ? (
              <li className="py-3 text-text-secondary">خانواده‌ای در این نسخه نیست.</li>
            ) : (
              jobFamilies.map((f) => (
                <li key={f.entityId} className="flex flex-wrap items-start justify-between gap-2 py-2">
                  <div>
                    <span className="font-medium text-text-primary">{f.name}</span>
                    {f.code ? (
                      <span className="mr-1 text-xs text-text-secondary">({f.code})</span>
                    ) : null}
                    <p className="mt-1 text-xs text-text-secondary">
                      {f.parentEntityId
                        ? `والد: ${familyById.get(f.parentEntityId)?.name ?? "—"}`
                        : "ریشه"}
                      {" · "}
                      وضعیت: {f.status}
                    </p>
                    {f.description ? (
                      <p className="text-xs text-text-secondary">{f.description}</p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="text-xs font-semibold text-danger"
                    disabled={deleteFamilyMutation.isPending}
                    onClick={() => {
                      if (window.confirm(`خانواده «${f.name}» حذف شود؟`)) {
                        deleteFamilyMutation.mutate(f.entityId);
                      }
                    }}
                  >
                    حذف
                  </button>
                </li>
              ))
            )}
          </ul>
          {deleteFamilyMutation.isError ? (
            <p className="text-xs text-danger">
              {getApiErrorMessage(deleteFamilyMutation.error, "حذف خانواده ناموفق بود.")}
            </p>
          ) : null}
        </>
      ) : (
        <>
          <div className="space-y-2 rounded-xl border border-dashed border-border bg-background/40 p-3">
            <p className="text-xs font-semibold text-text-secondary">افزودن رده شغلی</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                placeholder="نام رده *"
                value={levelName}
                onChange={(e) => setLevelName(e.target.value)}
              />
              <input
                type="number"
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                placeholder="رتبه (عدد) *"
                value={levelRank}
                onChange={(e) => setLevelRank(e.target.value)}
              />
              <input
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                placeholder="کد"
                value={levelCode}
                onChange={(e) => setLevelCode(e.target.value)}
              />
              <input
                className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
                placeholder="توضیحات"
                value={levelDescription}
                onChange={(e) => setLevelDescription(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="primary"
              disabled={
                !levelName.trim() ||
                !Number.isFinite(Number(levelRank)) ||
                createLevelMutation.isPending
              }
              onClick={() => createLevelMutation.mutate()}
            >
              ثبت رده
            </Button>
            {createLevelMutation.isError ? (
              <p className="text-xs text-danger">
                {getApiErrorMessage(createLevelMutation.error, "ایجاد رده ناموفق بود.")}
              </p>
            ) : null}
          </div>

          <ul className="divide-y divide-border text-sm">
            {jobLevels.length === 0 ? (
              <li className="py-3 text-text-secondary">رده‌ای در این نسخه نیست.</li>
            ) : (
              [...jobLevels]
                .sort((a, b) => a.rank - b.rank)
                .map((l) => (
                  <li
                    key={l.entityId}
                    className="flex flex-wrap items-start justify-between gap-2 py-2"
                  >
                    <span>
                      <span className="font-medium text-text-primary">{l.name}</span>
                      <span className="mr-2 text-xs text-text-secondary">
                        رتبه {toFarsiNumber(String(l.rank))}
                        {l.code ? ` · ${l.code}` : ""}
                      </span>
                      {l.description ? (
                        <p className="text-xs text-text-secondary">{l.description}</p>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      className="text-xs font-semibold text-danger"
                      disabled={deleteLevelMutation.isPending}
                      onClick={() => {
                        if (window.confirm(`رده «${l.name}» حذف شود؟`)) {
                          deleteLevelMutation.mutate(l.entityId);
                        }
                      }}
                    >
                      حذف
                    </button>
                  </li>
                ))
            )}
          </ul>
          {deleteLevelMutation.isError ? (
            <p className="text-xs text-danger">
              {getApiErrorMessage(deleteLevelMutation.error, "حذف رده ناموفق بود.")}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
        active ? "bg-primary text-white" : "bg-background text-text-secondary"
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
