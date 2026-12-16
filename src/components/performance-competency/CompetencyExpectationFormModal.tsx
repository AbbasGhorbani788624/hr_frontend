import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useMemo, useState } from "react";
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
import { competencyAssessmentMethodLabel, importanceLabel } from "./labels";
import {
  publishCompetencyProfileIfNeeded,
  resolveProfileForCompetencyMutation,
} from "./resolveCompetencyProfile";
import { entityProfilesQueryKey } from "./entityProfileApi";
import type { JunctionCompetencyLine, OrgScope } from "./types";
import { competencyTypes } from "../competencies/competencySchema";
import type { EmployeeScopeOption } from "./EmployeeScopeSelector";

type Mode = "pick" | "create";

type Props = {
  companyId: string;
  companyName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  lockOwner?: boolean;
  scope: OrgScope;
  ownerId: string;
  editCompetencyId: string | null;
  existingCompetencyIds: string[];
  editInitialLine?: JunctionCompetencyLine | null;
  selectedEmployeeTargets?: EmployeeScopeOption[];
  onBatchOwnersCompleted?: (employeeIds: string[]) => void;
};

class PartialEmployeeCompetencySaveError extends Error {
  readonly completedEmployeeIds: string[];
  readonly failedEmployeeId: string;
  readonly originalError: unknown;

  constructor(
    completedEmployeeIds: string[],
    failedEmployeeId: string,
    originalError: unknown,
  ) {
    super("Employee competency batch only partially completed");
    this.completedEmployeeIds = completedEmployeeIds;
    this.failedEmployeeId = failedEmployeeId;
    this.originalError = originalError;
  }
}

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
  lockOwner = false,
  scope,
  ownerId,
  editCompetencyId,
  existingCompetencyIds,
  editInitialLine,
  selectedEmployeeTargets = [],
  onBatchOwnersCompleted,
}: Props) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>("pick");
  const [competencyId, setCompetencyId] = useState(editCompetencyId ?? "");
  const [levelId, setLevelId] = useState(() => {
    if (!editInitialLine || !editCompetencyId) return "";
    const levelField = levelFieldForScope(scope);
    return (
      (editInitialLine[levelField] as string) ??
      editInitialLine.requiredLevelId ??
      editInitialLine.expectedLevelId ??
      ""
    );
  });
  const [importance, setImportance] = useState(
    editInitialLine?.importance ?? "IMPORTANT",
  );
  const [weight, setWeight] = useState(
    editInitialLine?.weight != null ? String(editInitialLine.weight) : "",
  );
  const [description] = useState(
    editInitialLine?.description ?? "",
  );
  const [assessmentMethod, setAssessmentMethod] = useState(
    editInitialLine?.assessmentMethod ?? "",
  );
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newType, setNewType] = useState<string>("GENERAL");
  const [newCompetencyLevelNumber, setNewCompetencyLevelNumber] = useState(3);
  const isEmployeeBatch =
    !editCompetencyId &&
    scope === "EMPLOYEE" &&
    selectedEmployeeTargets.length > 0;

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
    queryFn: async () => {
      const levels = (
        await api.get<{ success: true; data: LevelOption[] }>(
          `/company/competencies/${encodeURIComponent(competencyId)}/levels`,
        )
      ).data.data;
      return levels.length
        ? levels
        : ensureDefaultCompetencyLevels(competencyId);
    },
  });

  const defaultLevelId =
    levelsQuery.data?.find((level) => level.level === 3)?.id ??
    levelsQuery.data?.[0]?.id ??
    "";

  const saveMutation = useMutation({
    mutationFn: async () => {
      let cid = competencyId;
      let effectiveLevelId = levelId || defaultLevelId;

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
        !isEmployeeBatch &&
        !editCompetencyId &&
        existingCompetencyIds.includes(cid)
      ) {
        throw new Error("duplicate");
      }

      const levelField = levelFieldForScope(scope);
      const draftLine: JunctionCompetencyLine = {
        id: "new",
        competencyId: cid,
        [levelField]: effectiveLevelId,
        importance,
        weight: weight || null,
        description: description || null,
        assessmentMethod: assessmentMethod || null,
      };

      const targets =
        scope === "EMPLOYEE" && selectedEmployeeTargets.length
          ? selectedEmployeeTargets
          : [{ id: ownerId, name: "" }];
      const preparedTargets = [];
      for (const target of targets) {
        const { profileId, needsApply } =
          await resolveProfileForCompetencyMutation(
            companyId,
            scope,
            target.id,
          );
        const existing = (
          await api.get<{ success: true; data: JunctionCompetencyLine[] }>(
            `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profileId)}/competency-lines`,
          )
        ).data.data;
        if (
          !editCompetencyId &&
          existing.some((line) => line.competencyId === cid)
        ) {
          throw new Error(
            `duplicateEmployee:${target.name || "یکی از کارمندان انتخاب‌شده"}`,
          );
        }
        preparedTargets.push({ ...target, profileId, needsApply, existing });
      }

      const completedEmployeeIds: string[] = [];
      const profileIds: string[] = [];
      for (const target of preparedTargets) {
        const merged = target.existing
          .filter((line) => line.competencyId !== cid)
          .concat(draftLine);
        try {
          await api.put(
            `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(target.profileId)}/competency-lines`,
            {
              competencies: merged.map((line) =>
                buildCompetencyLinePayload(scope, line),
              ),
            },
          );
          await publishCompetencyProfileIfNeeded(
            companyId,
            target.profileId,
            target.needsApply,
          );
          profileIds.push(target.profileId);
          if (isEmployeeBatch) completedEmployeeIds.push(target.id);
        } catch (error) {
          if (isEmployeeBatch && completedEmployeeIds.length > 0) {
            throw new PartialEmployeeCompetencySaveError(
              completedEmployeeIds,
              target.id,
              error,
            );
          }
          throw error;
        }
      }
      return { profileIds, completedEmployeeIds };
    },
    onSuccess: async (result) => {
      toast.success(
        editCompetencyId
          ? "شایستگی به‌روزرسانی شد."
          : isEmployeeBatch
            ? `شایستگی برای ${selectedEmployeeTargets.length} کارمند ثبت شد.`
            : "شایستگی اضافه شد.",
      );
      if (result?.profileIds.length) {
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "entity-profiles"],
        });
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "competency-lines"],
        });
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "competency-expectations-coverage"],
        });
        for (const targetId of isEmployeeBatch
          ? selectedEmployeeTargets.map((target) => target.id)
          : [scope === "COMPANY" ? companyId : ownerId]) {
          await queryClient.invalidateQueries({
            queryKey: entityProfilesQueryKey(companyId, scope, targetId),
          });
        }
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
      if (err instanceof Error && err.message.startsWith("duplicateEmployee:")) {
        setError(
          `شایستگی قبلاً برای «${err.message.slice("duplicateEmployee:".length)}» ثبت شده است. پیش از ثبت گروهی، انتخاب‌ها را اصلاح کنید.`,
        );
        return;
      }
      if (err instanceof PartialEmployeeCompetencySaveError) {
        onBatchOwnersCompleted?.(err.completedEmployeeIds);
        void onSuccess();
        const completedNames = err.completedEmployeeIds
          .map(
            (id) =>
              selectedEmployeeTargets.find((employee) => employee.id === id)
                ?.name,
          )
          .filter(Boolean);
        const failedName =
          selectedEmployeeTargets.find(
            (employee) => employee.id === err.failedEmployeeId,
          )?.name ?? "کارمند بعدی";
        const detail = getApiErrorMessage(
          err.originalError,
          "ثبت شایستگی ناموفق بود.",
        );
        setError(
          `${completedNames.length} نفر ثبت شدند (${completedNames.join("، ")}). ثبت برای «${failedName}» و افراد بعدی انجام نشد. افراد ثبت‌شده از انتخاب خارج شدند. ${detail}`,
        );
        return;
      }
      setError(getApiErrorMessage(err, "ذخیره ناموفق بود."));
    },
  });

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
          if (mode === "pick" && !(levelId || defaultLevelId)) {
            setError("سطح مورد انتظار را انتخاب کنید.");
            return;
          }
          saveMutation.mutate();
        }}
        className="rounded-lg bg-primary px-4 py-2 text-sm text-white"
      >
        {isEmployeeBatch
          ? `ذخیره برای ${selectedEmployeeTargets.length} کارمند`
          : "ذخیره برای این مالک"}
      </Button>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        editCompetencyId
          ? "ویرایش شایستگی"
          : isEmployeeBatch
            ? `افزودن شایستگی برای ${selectedEmployeeTargets.length} کارمند`
            : "افزودن شایستگی"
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
        {isEmployeeBatch ? (
          <div className="space-y-2 rounded-xl border border-primary/20 bg-primary-light/10 p-3">
            <p className="text-sm font-semibold text-text-primary">
              این شایستگی برای {selectedEmployeeTargets.length} کارمند ثبت می‌شود.
            </p>
            <ul className="max-h-28 space-y-1 overflow-y-auto text-xs text-text-secondary">
              {selectedEmployeeTargets.map((employee) => (
                <li key={employee.id}>
                  {employee.name}
                  {employee.employeeCode
                    ? ` (${employee.employeeCode})`
                    : ""}
                </li>
              ))}
            </ul>
            <Button
              type="button"
              onClick={onClose}
              className="text-xs font-medium text-primary hover:underline"
            >
              بازگشت به انتخاب کارمند
            </Button>
          </div>
        ) : null}
        {error ? (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}

        {!editCompetencyId ? (
          <div className="flex gap-2 rounded-lg border border-border p-1">
            <Button
              type="button"
              className={`flex-1 rounded-md py-2 text-sm ${
                mode === "pick"
                  ? "bg-primary text-white"
                  : "text-text-secondary"
              }`}
              onClick={() => setMode("pick")}
            >
              انتخاب از بانک شایستگی‌ها
            </Button>
            <Button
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
            </Button>
          </div>
        ) : null}

        {mode === "pick" ? (
          <>
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در نام یا توضیحات…"
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
              disabled={Boolean(editCompetencyId)}
            />
            <Select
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
            </Select>
          </>
        ) : (
          <div className="space-y-3">
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="عنوان شایستگی *"
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
            />
            <Select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
            >
              {competencyTypes.map((t) => (
                <option key={t} value={t}>
                  {competencyTypeLabels[t] ?? t}
                </option>
              ))}
            </Select>
            <Textarea
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="توضیحات شایستگی"
              rows={2}
              className="w-full rounded-lg border border-border px-3 py-2 text-sm"
            />
          </div>
        )}

        <label className="block text-sm">
          <span className="mb-1 block text-text-secondary">
            سطح مورد انتظار
          </span>
          {mode === "create" ? (
            <Select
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
            </Select>
          ) : (
            <>
              {levelsQuery.isLoading ? (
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
              <Select
                value={levelId || defaultLevelId}
                onChange={(e) => setLevelId(e.target.value)}
                disabled={levelsQuery.isLoading}
                className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-sm"
              >
                <option value="">انتخاب…</option>
                {(levelsQuery.data ?? []).map((l) => (
                  <option key={l.id} value={l.id}>
                    {toFarsiNumber(String(l.level))} — {l.title}
                  </option>
                ))}
              </Select>
            </>
          )}
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block text-text-secondary">اهمیت</span>
            <Select
              value={importance}
              onChange={(e) => setImportance(e.target.value)}
              className="h-10 w-full rounded-lg border border-border px-3 text-sm"
            >
              {Object.entries(importanceLabel).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-text-secondary">
              وزن (اختیاری)
            </span>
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
          <span className="mb-1 block text-text-secondary">
            روش ارزیابی روی این خط
          </span>
          <Select
            value={assessmentMethod}
            onChange={(e) => setAssessmentMethod(e.target.value)}
            className="mt-1 h-10 w-full rounded-lg border border-border px-3 text-sm"
          >
            <option value="">انتخاب نشده</option>
            {Object.entries(competencyAssessmentMethodLabel).map(
              ([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ),
            )}
          </Select>
        </label>

        {saveMutation.isPending ? (
          <LoaderCircle className="size-5 animate-spin text-primary" />
        ) : null}
      </div>
    </Modal>
  );
}
