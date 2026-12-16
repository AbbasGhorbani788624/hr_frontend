import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionIconButtonDangerClassName,
} from "../ui/tableStyles";
import { EntityProfileVersionPanel, useWorkingProfile } from "./EntityProfileVersionPanel";
import {
  levelFieldForScope,
  supportsImportanceWeight,
} from "./entityProfileApi";
import {
  competencyLineSourceLabel,
  competencyAssessmentMethodLabel,
  importanceLabel,
  scopeLabel,
} from "./labels";
import type { JunctionCompetencyLine, OrgScope } from "./types";
import { useOrgEntityOptions } from "./useOrgEntityOptions";

type CompetencyOption = { id: string; name: string; code: string | null };
type LevelOption = { id: string; level: number; title: string | null };

type CompetencyProfileWorkflowProps = {
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
};

export function CompetencyProfileWorkflow({
  companyId,
  companyName,
  scope,
  entityId,
}: CompetencyProfileWorkflowProps) {
  const queryClient = useQueryClient();
  const [profileId, setProfileId] = useState("");
  const [selectedCompetencyId, setSelectedCompetencyId] = useState("");
  const [selectedLevelId, setSelectedLevelId] = useState("");
  const [importance, setImportance] = useState("IMPORTANT");
  const [weight, setWeight] = useState("");
  const [description, setDescription] = useState("");
  const [assessmentMethod, setAssessmentMethod] = useState("");
  const [actionError, setActionError] = useState("");

  const { workingProfile, canEditProfile, entityKey } = useWorkingProfile(
    companyId,
    scope,
    entityId,
    profileId,
  );
  const { options: entityOptions } = useOrgEntityOptions(
    companyId,
    scope,
    companyName,
  );
  const entityLabel =
    scope === "COMPANY"
      ? companyName || "شرکت"
      : entityOptions.find((o) => o.id === entityId)?.label ?? "—";

  const entityReady = scope === "COMPANY" || Boolean(entityId);
  const levelField = levelFieldForScope(scope);
  const showMeta = supportsImportanceWeight(scope);

  const linesQuery = useQuery({
    queryKey: ["company", companyId, "profile", workingProfile?.id, "competency-lines"],
    enabled: Boolean(workingProfile?.id),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile!.id)}/competency-lines`,
        )
      ).data.data,
  });

  const competenciesQuery = useQuery({
    queryKey: ["company", companyId, "competencies", "options"],
    enabled: Boolean(companyId) && canEditProfile,
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: CompetencyOption[];
        }>(`/companies/${encodeURIComponent(companyId)}/competencies`, {
          params: { page: 1, limit: 100 },
        })
      ).data.data,
  });

  const levelsQuery = useQuery({
    queryKey: ["company", companyId, "competency-levels", selectedCompetencyId],
    enabled: Boolean(selectedCompetencyId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: LevelOption[] }>(
          `/company/competencies/${encodeURIComponent(selectedCompetencyId)}/levels`,
        )
      ).data.data,
  });

  const competencyNameById = useMemo(
    () => new Map((competenciesQuery.data ?? []).map((c) => [c.id, c.name])),
    [competenciesQuery.data],
  );

  const competencyIds = useMemo(
    () => [
      ...new Set((linesQuery.data ?? []).map((line) => line.competencyId)),
    ],
    [linesQuery.data],
  );

  const levelLookups = useQuery({
    queryKey: [
      "company",
      companyId,
      "competency-level-lookup",
      competencyIds.join(","),
    ],
    enabled: competencyIds.length > 0,
    queryFn: async () => {
      const entries: Record<string, Record<string, string>> = {};
      await Promise.all(
        competencyIds.map(async (competencyId) => {
          const res = await api.get<{ success: true; data: LevelOption[] }>(
            `/company/competencies/${encodeURIComponent(competencyId)}/levels`,
          );
          const byId: Record<string, string> = {};
          for (const level of res.data.data) {
            byId[level.id] = level.title
              ? `${toFarsiNumber(String(level.level))} — ${level.title}`
              : toFarsiNumber(String(level.level));
          }
          entries[competencyId] = byId;
        }),
      );
      return entries;
    },
  });

  const formatLevel = (line: JunctionCompetencyLine) => {
    const levelId = line[levelField] ?? "";
    if (!levelId) return "—";
    const label = levelLookups.data?.[line.competencyId]?.[levelId];
    return label ?? levelId.slice(0, 8) + "…";
  };

  const saveLinesMutation = useMutation({
    mutationFn: async (lines: Record<string, unknown>[]) => {
      if (!workingProfile?.id) throw new Error("profile");
      await api.put(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile.id)}/competency-lines`,
        { competencies: lines },
      );
    },
    onSuccess: async () => {
      toast.success("شایستگی‌های مدیر ذخیره شد.");
      await linesQuery.refetch();
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "competency-overview"],
      });
    },
    onError: (error) =>
      setActionError(getApiErrorMessage(error, "ذخیره خطوط ناموفق بود.")),
  });

  const buildLinePayload = (line: JunctionCompetencyLine) => {
    const levelId =
      line[levelField] ??
      line.requiredLevelId ??
      line.expectedLevelId ??
      null;
    const payload: Record<string, unknown> = {
      competencyId: line.competencyId,
      [levelField]: levelId,
    };
    if (showMeta) {
      if (line.importance) payload.importance = line.importance;
      if (line.weight != null && line.weight !== "") payload.weight = line.weight;
      if (line.description) payload.description = line.description;
      if (line.assessmentMethod) {
        payload.assessmentMethod = line.assessmentMethod;
      }
    }
    return payload;
  };

  const addLine = async () => {
    if (!selectedCompetencyId) return;
    setActionError("");
    const existing = linesQuery.data ?? [];
    if (existing.some((l) => l.competencyId === selectedCompetencyId)) {
      setActionError("این شایستگی قبلاً در پروفایل است.");
      return;
    }
    const newLine: JunctionCompetencyLine = {
      id: "new",
      competencyId: selectedCompetencyId,
      [levelField]: selectedLevelId || null,
      importance: showMeta ? importance : undefined,
      weight: showMeta && weight ? weight : null,
      description: showMeta && description ? description : null,
      assessmentMethod:
        showMeta && assessmentMethod ? assessmentMethod : undefined,
    };
    const lines = [...existing.map(buildLinePayload), buildLinePayload(newLine)];
    await saveLinesMutation.mutateAsync(lines);
    setSelectedCompetencyId("");
    setSelectedLevelId("");
    setWeight("");
    setDescription("");
    setAssessmentMethod("");
  };

  const removeLine = async (competencyId: string) => {
    const lines = (linesQuery.data ?? [])
      .filter((l) => l.competencyId !== competencyId)
      .map(buildLinePayload);
    await saveLinesMutation.mutateAsync(lines);
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfile?.id) throw new Error("profile");
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile.id)}/competency-section/submit`,
      );
    },
    onSuccess: async () => {
      toast.success("بخش شایستگی برای تأیید ارسال شد.");
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "entity-profiles", scope, entityKey],
      });
    },
    onError: (error) =>
      setActionError(getApiErrorMessage(error, "ارسال برای تأیید ناموفق بود.")),
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      if (!workingProfile?.id) throw new Error("profile");
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(workingProfile.id)}/apply`,
        {},
      );
    },
    onSuccess: async () => {
      toast.success("نسخه شایستگی فعال شد.");
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "entity-profiles", scope, entityKey],
      });
      await queryClient.invalidateQueries({ queryKey: ["company", companyId, "setup-progress"] });
    },
    onError: (error) =>
      setActionError(getApiErrorMessage(error, "فعال‌سازی ناموفق بود.")),
  });

  return (
    <div className="space-y-5">
      {entityReady ? (
        <EntityProfileVersionPanel
          companyId={companyId}
          scope={scope}
          entityId={entityKey}
          profileId={profileId}
          onProfileIdChange={setProfileId}
          onError={setActionError}
        />
      ) : null}

      {workingProfile ? (
        <section className="rounded-2xl border border-border bg-surface p-5 space-y-4">
          <h3 className="text-sm font-bold text-text-primary">
            شایستگی‌های مدیر — {scopeLabel[scope]}
            {scope !== "COMPANY" ? ` · ${entityLabel}` : ""} — نسخه{" "}
            {toFarsiNumber(String(workingProfile.version))}
          </h3>
          <p className="text-xs text-text-secondary">
            سطح مورد انتظار همان چیزی است که سازمان از این موجودیت انتظار دارد؛
            سطح واقعی فرد در فاز ارزیابی مشخص می‌شود.
          </p>

          {linesQuery.isLoading ? (
            <LoaderCircle className="size-5 animate-spin" />
          ) : (linesQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-text-secondary">
              هنوز شایستگی‌ای در این نسخه ثبت نشده است.
            </p>
          ) : (
            <div className="data-table-viewport">
              <table className={dataTableClassName}>
                <thead>
                  <tr className="border-b border-border text-text-secondary">
                    <th className={dataTableHeadCellClassName}>شایستگی</th>
                    <th className={dataTableHeadCellClassName}>سطح مورد انتظار</th>
                    {showMeta ? (
                      <>
                        <th className={dataTableHeadCellClassName}>اهمیت</th>
                        <th className={dataTableHeadCellClassName}>وزن</th>
                      </>
                    ) : null}
                    <th className={dataTableHeadCellClassName}>منبع</th>
                    <th className={dataTableHeadCellClassName}>وضعیت</th>
                    {canEditProfile ? (
                      <th className={dataTableHeadCellClassName}>حذف</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {(linesQuery.data ?? []).map((line) => (
                    <tr key={line.id} className="border-b border-border/60">
                      <td className={`${dataTableBodyCellClassName} text-right`}>
                        {competencyNameById.get(line.competencyId) ??
                          line.competencyId}
                      </td>
                      <td className={dataTableBodyCellClassName}>{formatLevel(line)}</td>
                      {showMeta ? (
                        <>
                          <td className={dataTableBodyCellClassName}>
                            {line.importance
                              ? importanceLabel[line.importance] ?? line.importance
                              : "—"}
                          </td>
                          <td className={dataTableBodyCellClassName}>
                            {line.weight != null
                              ? toFarsiNumber(String(line.weight))
                              : "—"}
                          </td>
                        </>
                      ) : null}
                      <td className={dataTableBodyCellClassName}>
                        {line.source
                          ? competencyLineSourceLabel[line.source] ?? line.source
                          : "—"}
                      </td>
                      <td className={dataTableBodyCellClassName}>
                        {line.status ?? "—"}
                      </td>
                      {canEditProfile ? (
                        <td className={dataTableBodyCellClassName}>
                          <Button
                            type="button"
                            className={rowActionIconButtonDangerClassName}
                            aria-label="حذف از پیش‌نویس"
                            disabled={saveLinesMutation.isPending}
                            onClick={() => void removeLine(line.competencyId)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {canEditProfile ? (
            <div className="rounded-xl border border-dashed border-border p-4 space-y-3">
              <p className="text-xs font-medium text-text-primary">افزودن شایستگی</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  value={selectedCompetencyId}
                  onChange={(event) => {
                    setSelectedCompetencyId(event.target.value);
                    setSelectedLevelId("");
                  }}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
                >
                  <option value="">شایستگی…</option>
                  {(competenciesQuery.data ?? []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
                <Select
                  value={selectedLevelId}
                  disabled={!selectedCompetencyId}
                  onChange={(event) => setSelectedLevelId(event.target.value)}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
                >
                  <option value="">سطح مورد انتظار…</option>
                  {(levelsQuery.data ?? []).map((level) => (
                    <option key={level.id} value={level.id}>
                      {toFarsiNumber(String(level.level))}
                      {level.title ? ` — ${level.title}` : ""}
                    </option>
                  ))}
                </Select>
                {showMeta ? (
                  <>
                    <Select
                      value={importance}
                      onChange={(event) => setImportance(event.target.value)}
                      className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
                    >
                      {Object.entries(importanceLabel).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </Select>
                    <Input
                      value={weight}
                      onChange={(event) => setWeight(event.target.value)}
                      placeholder="وزن"
                      className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
                    />
                    <Select
                      value={assessmentMethod}
                      onChange={(event) =>
                        setAssessmentMethod(event.target.value)
                      }
                      className="h-10 rounded-xl border border-border bg-background px-3 text-sm"
                    >
                      <option value="">روش ارزیابی (اختیاری)…</option>
                      {Object.entries(competencyAssessmentMethodLabel).map(
                        ([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ),
                      )}
                    </Select>
                    <Textarea
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="توضیحات (اختیاری)"
                      rows={2}
                      className="sm:col-span-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </>
                ) : null}
              </div>
              <Button
                type="button"
                disabled={
                  saveLinesMutation.isPending ||
                  !selectedCompetencyId ||
                  !selectedLevelId
                }
                onClick={() => void addLine()}
                className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
              >
                افزودن به پیش‌نویس
              </Button>
            </div>
          ) : null}

          {canEditProfile ? (
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button
                type="button"
                disabled={submitMutation.isPending}
                onClick={() => void submitMutation.mutate()}
                className="h-10 rounded-xl border border-border bg-surface px-4 text-sm"
              >
                ارسال برای تأیید
              </Button>
              <Button
                type="button"
                disabled={
                  applyMutation.isPending || (linesQuery.data?.length ?? 0) === 0
                }
                onClick={() => void applyMutation.mutate()}
                className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
              >
                فعال‌سازی نسخه شایستگی
              </Button>
            </div>
          ) : null}
        </section>
      ) : entityReady ? (
        <p className="text-sm text-text-secondary">
          برای مدیریت شایستگی‌ها، ابتدا یک نسخه پروفایل ایجاد یا انتخاب کنید.
        </p>
      ) : null}

      {actionError ? (
        <p className="text-sm text-danger" role="alert">
          {actionError}
        </p>
      ) : null}
    </div>
  );
}