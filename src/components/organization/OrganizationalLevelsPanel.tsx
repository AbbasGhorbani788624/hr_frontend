import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  createDraftOrgLevel,
  fetchDraftContent,
  updateDraftOrgLevel,
} from "../../lib/orgStructureVersionDraftApi";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { DEPARTMENT_ORGANIZATIONAL_LEVEL_EXAMPLES } from "./departmentOrganizationalLevelLabels";

type Level = {
  id: string;
  name: string;
  code: string;
  rank: number;
};

const fieldClass =
  "mt-2 h-10 w-full rounded-xl border border-border bg-input px-3 text-sm";

/** ارتفاع ثابت نوار چیپ‌ها؛ با افزایش تعداد رده، فقط اسکرول افقی فعال می‌شود. */
const CHIP_STRIP_HEIGHT_CLASS = "h-[3.25rem]";

type OrganizationalLevelsPanelProps = {
  companyId: string;
  draftVersionId?: string;
  draftFromBlank?: boolean;
  onDraftMutated?: () => Promise<void>;
};

export function OrganizationalLevelsPanel({
  companyId,
  draftVersionId,
  draftFromBlank = false,
  onDraftMutated,
}: OrganizationalLevelsPanelProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingLevel, setEditingLevel] = useState<Level | null>(null);
  const [name, setName] = useState("");
  const [rank, setRank] = useState("1");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const levelsQueryKey = ["company", companyId, "organizational-levels", draftVersionId ?? "live"] as const;

  const draftContentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    enabled: Boolean(companyId && draftVersionId),
    queryFn: () => fetchDraftContent(companyId, draftVersionId!),
  });

  const levelsQuery = useQuery({
    queryKey: levelsQueryKey,
    enabled: Boolean(companyId) && (!draftVersionId || Boolean(draftContentQuery.data)),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return draftContentQuery.data.orgLevels.map((row) => ({
          id: row.entityId,
          name: row.name,
          code: row.code,
          rank: row.rank,
        }));
      }
      return (
        await api.get<{ success: true; data: Level[] }>(
          `/companies/${encodeURIComponent(companyId)}/department-organizational-levels`,
        )
      ).data.data;
    },
  });

  const invalidateLevels = async () => {
    await queryClient.invalidateQueries({ queryKey: levelsQueryKey });
    if (draftVersionId) {
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
      });
      await onDraftMutated?.();
    }
  };

  const openCreateModal = () => {
    setEditingLevel(null);
    setName("");
    setRank("1");
    setError("");
    setOpen(true);
  };

  const openEditModal = (level: Level) => {
    setEditingLevel(level);
    setName(level.name);
    setRank(String(level.rank));
    setError("");
    setOpen(true);
  };

  const closeModal = () => {
    if (saveMutation.isPending) {
      return;
    }
    setOpen(false);
    setEditingLevel(null);
    setError("");
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        rank: Number(rank),
      };
      if (draftVersionId) {
        if (editingLevel) {
          await updateDraftOrgLevel(companyId, draftVersionId, editingLevel.id, payload);
        } else {
          await createDraftOrgLevel(companyId, draftVersionId, payload);
        }
        return;
      }
      if (editingLevel) {
        await api.patch(
          `/companies/${encodeURIComponent(companyId)}/department-organizational-levels/${encodeURIComponent(editingLevel.id)}`,
          payload,
        );
        return;
      }
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/department-organizational-levels`,
        payload,
      );
    },
    onSuccess: async () => {
      toast.success(editingLevel ? "رده سازمانی به‌روزرسانی شد." : "رده سازمانی ایجاد شد.");
      setOpen(false);
      setEditingLevel(null);
      setName("");
      setRank("1");
      await invalidateLevels();
    },
    onError: (e) =>
      setError(
        getApiErrorMessage(
          e,
          editingLevel ? "ویرایش رده ناموفق بود." : "ایجاد رده ناموفق بود.",
        ),
      ),
  });

  const isEdit = editingLevel !== null;

  const normalizedSearch = search.trim().toLowerCase();
  const visibleLevels = useMemo(() => {
    const rows = levelsQuery.data ?? [];
    if (!normalizedSearch) {
      return rows;
    }
    return rows.filter(
      (level) =>
        level.name.toLowerCase().includes(normalizedSearch) ||
        String(level.rank).includes(normalizedSearch),
    );
  }, [levelsQuery.data, normalizedSearch]);

  const totalLevels = (levelsQuery.data ?? []).length;

  return (
    <div className="rounded-2xl border border-border bg-background/40 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2 sm:items-center">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-text-primary">رده‌های سازمانی واحد</h3>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            مثلاً {DEPARTMENT_ORGANIZATIONAL_LEVEL_EXAMPLES} — برای طبقه‌بندی واحدها
            در ساختار.
            {draftVersionId && draftFromBlank
              ? " در طراحی از صفر، رده‌ها را خودتان در این نسخه تعریف کنید."
              : draftVersionId
                ? " رده‌های ساختار فعال در این نسخه کپی شده‌اند؛ ویرایش فقط روی همین پیش‌نویس اثر دارد."
                : " رده‌های استاندارد هنگام بارگذاری خودکار تکمیل می‌شوند."}{" "}
            روی هر رده کلیک کنید تا نام و رتبه را ویرایش کنید.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreateModal}
          className="h-9 shrink-0 gap-1 rounded-xl border border-primary/40 px-3 text-xs text-primary"
        >
          <Plus className="size-4" aria-hidden />
          رده جدید
        </Button>
      </div>
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="جستجو نام یا رتبه رده…"
        className="h-9 rounded-xl border border-border bg-input px-3 text-xs"
        aria-label="جستجو در رده‌های سازمانی"
      />
      <div
        className={`${CHIP_STRIP_HEIGHT_CLASS} min-h-[3.25rem] max-h-[3.25rem] overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-xl border border-border/80 bg-background/60`}
        dir="rtl"
        aria-label="فهرست رده‌های سازمانی"
        role="region"
      >
        {levelsQuery.isLoading ? (
          <div
            className="flex h-full items-center justify-center gap-2 text-xs text-text-secondary"
            role="status"
          >
            <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden />
            در حال بارگذاری…
          </div>
        ) : totalLevels === 0 ? (
          <div className="flex h-full items-center justify-center px-3 text-xs text-text-secondary">
            هنوز رده‌ای تعریف نشده است.
          </div>
        ) : visibleLevels.length === 0 ? (
          <div className="flex h-full items-center justify-center px-3 text-xs text-text-secondary">
            رده‌ای با این جستجو پیدا نشد.
          </div>
        ) : (
          <ul className="flex h-full min-w-min flex-nowrap items-center gap-2 px-2 text-xs">
            {visibleLevels.map((level) => (
              <li key={level.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(level)}
                  className="inline-flex max-w-none items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-surface px-2.5 py-2 text-right transition hover:border-primary/40 hover:bg-primary-light/10"
                  aria-label={`ویرایش ${level.name}`}
                >
                  <Pencil className="size-3 shrink-0 text-text-secondary" aria-hidden />
                  <span className="font-medium text-text-primary">{level.name}</span>
                  <span className="text-text-secondary">
                    (رتبه {toFarsiNumber(String(level.rank))})
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal
        isOpen={open}
        title={isEdit ? "ویرایش رده سازمانی" : "رده سازمانی جدید"}
        onClose={closeModal}
        footer={
          <>
            <Button
              type="button"
              onClick={closeModal}
              disabled={saveMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={
                saveMutation.isPending ||
                !name.trim() ||
                !Number.isInteger(Number(rank)) ||
                Number(rank) < 1
              }
              onClick={() => void saveMutation.mutate()}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              {saveMutation.isPending ? "در حال ذخیره…" : "ذخیره"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-sm font-medium">
            نام رده
            <Input value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
          </label>

          <label className="block text-sm font-medium">
            رتبه (عدد)
            <p className="mt-1 text-xs font-normal leading-5 text-text-secondary">
              عدد کمتر یعنی ردهٔ بالاتر در سلسله‌مراتب. رتبه در شرکت نباید تکراری باشد.
            </p>
            <PersianNumberInput
              min={1}
              value={rank}
              onValueChange={setRank}
              className={fieldClass}
            />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}