import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { buildCompetencyLinePayload } from "./competencyLineApi";
import {
  DEFAULT_LEVEL_TITLES,
  ensureDefaultCompetencyLevels,
} from "./ensureCompetencyLevels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { levelFieldForScope } from "./entityProfileApi";
import { importanceLabel } from "./labels";
import {
  publishCompetencyProfileIfNeeded,
  resolveProfileForCompetencyMutation,
} from "./resolveCompetencyProfile";
import { entityProfilesQueryKey } from "./entityProfileApi";
import type { JunctionCompetencyLine, OrgScope } from "./types";
import { competencyTypes } from "../competencies/competencySchema";

type Mode = "pick" | "create";

type Props = {
  companyId: string;
  companyName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onWorkingProfileId?: (profileId: string) => void;
  lockOwner?: boolean;
  scope: OrgScope;
  ownerId: string;
  editCompetencyId: string | null;
  existingCompetencyIds: string[];
  editInitialLine?: JunctionCompetencyLine | null;
};

type CompetencyOption = {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
};

type LevelOption = { id: string; level: number; title: string };

const competencyTypeLabels: Record<string, string> = {
  GENERAL: "عمومی",
  SPECIALIZED: "تخصصی",
  MANAGERIAL: "مدیریتی",
  BEHAVIORAL: "رفتاری",
};

export function CompetencyExpectationFormModal({
  companyId,
  isOpen,
  onClose,
  onSuccess,
  onWorkingProfileId,
  lockOwner = false,
  scope,
  ownerId,
  editCompetencyId,
  existingCompetencyIds,
  editInitialLine,
}: Props) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>("pick");
  const [competencyId, setCompetencyId] = useState("");
  const [levelId, setLevelId] = useState("");
  const [importance, setImportance] = useState("IMPORTANT");
  const [weight, setWeight] = useState("");
  const [description, setDescription] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newType, setNewType] = useState<string>("GENERAL");
  const [newCompetencyLevelNumber, setNewCompetencyLevelNumber] = useState(3);
  const [ensuringLevels, setEnsuringLevels] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode(editCompetencyId ? "pick" : "pick");
    setCompetencyId(editCompetencyId ?? "");
    setLevelId("");
    setImportance("IMPORTANT");
    setWeight("");
    setDescription("");
    setSearch("");
    setError("");
    setNewName("");
    setNewDescription("");
    setNewType("GENERAL");
    setNewCompetencyLevelNumber(3);
    if (editInitialLine && editCompetencyId) {
      const lf = levelFieldForScope(scope);
      setLevelId(
        (editInitialLine[lf] as string) ??
          editInitialLine.requiredLevelId ??
          editInitialLine.expectedLevelId ??
          "",
      );
      setImportance(editInitialLine.importance ?? "IMPORTANT");
      setWeight(
        editInitialLine.weight != null ? String(editInitialLine.weight) : "",
      );
      setDescription(editInitialLine.description ?? "");
    }
  }, [isOpen, editCompetencyId, editInitialLine, scope]);

  const competenciesQuery = useQuery({
    queryKey: ["company", companyId, "competencies", "modal"],
    enabled: isOpen,
    queryFn: async () =>
      (
        await api.get<{ success: true; data: CompetencyOption[] }>(
          `/companies/${encodeURIComponent(companyId)}/competencies`,
          { params: { page: 1, limit: 100, status: "ACTIVE" } },
        )
      ).data.data,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = competenciesQuery.data ?? [];
    if (q) {
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.code ?? "").toLowerCase().includes(q) ||
          (c.description ?? "").toLowerCase().includes(q),
      );
    }
    return rows;
  }, [competenciesQuery.data, search]);

  const levelsQuery = useQuery({
    queryKey: ["levels", competencyId],
    enabled: isOpen && mode === "pick" && Boolean(competencyId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: LevelOption[] }>(
          `/company/competencies/${encodeURIComponent(competencyId)}/levels`,
        )
      ).data.data,
  });

  useEffect(() => {
    if (!isOpen || mode !== "pick" || !competencyId) return;
    if (!levelsQuery.isSuccess || levelsQuery.isFetching) return;
    if ((levelsQuery.data?.length ?? 0) > 0) return;

    let cancelled = false;
    setEnsuringLevels(true);
    void (async () => {
      try {
        await ensureDefaultCompetencyLevels(competencyId);
        if (!cancelled) {
          await queryClient.invalidateQueries({
            queryKey: ["levels", competencyId],
          });
        }
      } catch {
        if (!cancelled) {
          setError("بارگذاری سطح‌های شایستگی ناموفق بود.");
        }
      } finally {
        if (!cancelled) setEnsuringLevels(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    mode,
    competencyId,
    levelsQuery.isSuccess,
    levelsQuery.isFetching,
    levelsQuery.data,
    queryClient,
  ]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      let cid = competencyId;
      let effectiveLevelId = levelId;

      if (mode === "create") {
        const created = await api.post<{ success: true; data: { id: string } }>(
          `/companies/${encodeURIComponent(companyId)}/competencies`,
          {
            name: newName.trim(),
            description: newDescription.trim() || null,
            competencyType: newType || null,
            status: "ACTIVE",
          },
        );
        cid = created.data.data.id;
        const levels = await ensureDefaultCompetencyLevels(cid);
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "competencies"],
        });
        effectiveLevelId =
          levels.find((l) => l.level === newCompetencyLevelNumber)?.id ??
          levels.find((l) => l.level === 3)?.id ??
          levels[0]?.id ??
          "";
      } else if (!effectiveLevelId && cid) {
        const levels = await ensureDefaultCompetencyLevels(cid);
        effectiveLevelId =
          levels.find((l) => l.level === 3)?.id ?? levels[0]?.id ?? "";
      }

      if (!cid || !effectiveLevelId) throw new Error("required");

      if (
        !editCompetencyId &&
        existingCompetencyIds.includes(cid)
      ) {
        throw new Error("duplicate");
      }

      const { profileId, needsApply } = await resolveProfileForCompetencyMutation(
        companyId,
        scope,
        ownerId,
      );

      const existing = (
        await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
          `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profileId)}/competency-lines`,
        )
      ).data.data;

      const levelField = levelFieldForScope(scope);
      const draftLine: JunctionCompetencyLine = {
        id: "new",
        competencyId: cid,
        [levelField]: effectiveLevelId,
        importance,
        weight: weight || null,
        description: description || null,
      };

      const merged = existing
        .filter((l) => l.competencyId !== cid)
        .concat(draftLine);

      await api.put(
        `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profileId)}/competency-lines`,
        {
          competencies: merged.map((l) => buildCompetencyLinePayload(scope, l)),
        },
      );
      await publishCompetencyProfileIfNeeded(companyId, profileId, needsApply);
      return { profileId };
    },
    onSuccess: async (result) => {
      toast.success(
        editCompetencyId ? "انتظار شایستگی به‌روزرسانی شد." : "انتظار شایستگی اضافه شد.",
      );
      if (result?.profileId) {
        onWorkingProfileId?.("");
        const entityKey = scope === "COMPANY" ? companyId : ownerId;
        await queryClient.invalidateQueries({
          queryKey: entityProfilesQueryKey(companyId, scope, entityKey),
        });
      }
      onSuccess();
      onClose();
    },
    onError: (err) => {
      if (err instanceof Error && err.message === "duplicate") {
        setError(
          "این شایستگی قبلاً برای این مالک ثبت شده است. آن را ویرایش کنید.",
        );
        return;
      }
      setError(getApiErrorMessage(err, "ذخیره ناموفق بود."));
    },
  });

  useEffect(() => {
    if (mode !== "pick" || !competencyId || !levelsQuery.data?.length || levelId) {
      return;
    }
    const preferred =
      levelsQuery.data.find((l) => l.level === 3) ?? levelsQuery.data[0];
    setLevelId(preferred.id);
  }, [mode, competencyId, levelsQuery.data, levelId]);

  const footer = (
    <div className="flex justify-end gap-2">
      <Button
        type="button"
        onClick={onClose}
        className="rounded-lg border border-border px-4 py-2 text-sm"
      >
        انصراف
      </Button>
      <Button
        type="button"
        disabled={saveMutation.isPending}
        onClick={() => {
          setError("");
          if (mode === "create" && !newName.trim()) {
            setError("عنوان شایستگی الزامی است.");
            return;
          }
          if (mode === "pick" && !competencyId) {
            setError("یک شایستگی انتخاب کنید.");
            return;
          }
          if (mode === "pick" && !levelId) {
            setError("سطح مورد انتظار را انتخاب کنید.");
            return;
          }
          saveMutation.mutate();
        }}
        className="rounded-lg bg-primary px-4 py-2 text-sm text-white"
      >
        ذخیره برای این مالک
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        editCompetencyId ? "ویرایش انتظار شایستگی" : "افزودن انتظار شایستگی"
      }
      description={
        lockOwner
          ? "شایستگی از بانک مرکزی انتخاب یا در همان بانک ایجاد می‌شود؛ سطح و اهمیت فقط برای همین مالک ذخیره می‌شوند."
          : undefined
      }
      size="lg"
      footer={footer}
    >
      <div className="space-y-4">
        {error ? (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}

        {!editCompetencyId ? (
          <div className="flex gap-2 rounded-lg border border-border p-1">
            <button
              type="button"
              className={`flex-1 rounded-md py-2 text-sm ${
                mode === "pick" ? "bg-primary text-white" : "text-text-secondary"
              }`}
              onClick={() => setMode("pick")}
            >
              انتخاب از بانک شایستگی‌ها
            </button>
            <button
              type="button"
              className={`flex-1 rounded-md py-2 text-sm ${
                mode === "create"
                  ? "bg-primary text-white"
                  : "text-text-secondary"
              }`}
              onClick={() => {
                setMode("create");
                setCompetencyId("");
              }}
            >
              تعریف شایستگی جدید در بانک
            </button>
          </div>
        ) : null}

        {mode === "pick" ? (
          <>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در نام یا توضیحات…"
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
              disabled={Boolean(editCompetencyId)}
            />
            <select
              value={competencyId}
              disabled={Boolean(editCompetencyId)}
              onChange={(e) => {
                setCompetencyId(e.target.value);
                setLevelId("");
              }}
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
            >
              <option value="">انتخاب شایستگی…</option>
              {filtered.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <div className="space-y-3">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="عنوان شایستگی *"
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
            >
              {competencyTypes.map((t) => (
                <option key={t} value={t}>
                  {competencyTypeLabels[t] ?? t}
                </option>
              ))}
            </select>
            <textarea
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="توضیحات شایستگی"
              rows={2}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            />
          </div>
        )}

        <label className="block text-sm">
          <span className="mb-1 block text-text-secondary">سطح مورد انتظار</span>
          {mode === "create" ? (
            <select
              value={newCompetencyLevelNumber}
              onChange={(e) =>
                setNewCompetencyLevelNumber(Number(e.target.value))
              }
              className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-sm"
            >
              {DEFAULT_LEVEL_TITLES.map((title, index) => {
                const n = index + 1;
                return (
                  <option key={n} value={n}>
                    {toFarsiNumber(String(n))} — {title}
                  </option>
                );
              })}
            </select>
          ) : (
            <>
              {ensuringLevels || levelsQuery.isLoading ? (
                <p className="mt-1 flex items-center gap-2 text-xs text-text-secondary">
                  <LoaderCircle className="size-3.5 animate-spin" />
                  در حال آماده‌سازی سطح‌های شایستگی…
                </p>
              ) : null}
              {levelsQuery.isError ? (
                <p className="mt-1 text-xs text-danger">
                  دریافت سطح‌ها ناموفق بود.
                </p>
              ) : null}
              <select
                value={levelId}
                onChange={(e) => setLevelId(e.target.value)}
                disabled={ensuringLevels || levelsQuery.isLoading}
                className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-sm"
              >
                <option value="">انتخاب…</option>
                {(levelsQuery.data ?? []).map((l) => (
                  <option key={l.id} value={l.id}>
                    {toFarsiNumber(String(l.level))} — {l.title}
                  </option>
                ))}
              </select>
            </>
          )}
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block text-text-secondary">اهمیت</span>
            <select
              value={importance}
              onChange={(e) => setImportance(e.target.value)}
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
            >
              {Object.entries(importanceLabel).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-text-secondary">وزن (اختیاری)</span>
            <PersianNumberInput
              min={0}
              decimal
              value={weight}
              onValueChange={setWeight}
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
            />
          </label>
        </div>

        <label className="block text-sm">
          <span className="mb-1 block text-text-secondary">توضیح انتظار</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm"
          />
        </label>

        {saveMutation.isPending ? (
          <LoaderCircle className="size-5 animate-spin text-primary" />
        ) : null}
      </div>
    </Modal>
  );
}