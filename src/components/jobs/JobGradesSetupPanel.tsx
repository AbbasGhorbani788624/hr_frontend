import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Layers,
  LoaderCircle,
  Pencil,
  Plus,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useCompany } from "../../company/CompanyContext";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  createDraftJobFamily,
  createDraftJobLevel,
  deleteDraftJobFamily,
  deleteDraftJobLevel,
  fetchDraftContent,
} from "../../lib/orgStructureVersionDraftApi";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { Modal } from "../ui/Modal";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

const inputClassName =
  "h-10 w-full rounded-xl border border-border bg-input px-3 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15";

const addButtonClassName =
  "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-on-status disabled:cursor-not-allowed disabled:opacity-45";

const iconButtonClassName =
  "inline-flex size-8 items-center justify-center rounded-lg border border-border text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary disabled:opacity-45";

type JobLevel = { id: string; name: string; rank: number; code: string | null };
type JobFamily = { id: string; name: string; code: string | null };

type CatalogRow = { id: string };

function CatalogList({
  items,
  emptyLabel,
  isLoading,
  renderLabel,
  onEdit,
  onDelete,
  deletingId,
}: {
  items: CatalogRow[];
  emptyLabel: string;
  isLoading: boolean;
  renderLabel: (item: CatalogRow) => ReactNode;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  deletingId: string | null;
}) {
  if (isLoading) {
    return (
      <div
        className="flex min-h-24 items-center justify-center gap-2 rounded-lg border border-border bg-input text-xs text-text-secondary"
        role="status"
      >
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        در حال بارگذاری…
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-background px-3 py-6 text-center text-xs leading-5 text-text-secondary">
        {emptyLabel}
      </p>
    );
  }

  return (
    <div className="max-h-56 overflow-y-auto rounded-lg border border-border bg-surface">
      <ul className="divide-y divide-border">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center gap-2 px-3 py-2.5 text-sm"
          >
            <Button
              type="button"
              disabled={Boolean(deletingId)}
              onClick={() => onEdit(item.id)}
              className={iconButtonClassName}
            >
              <Pencil className="size-3.5 shrink-0" aria-hidden />
              <span className="sr-only">ویرایش</span>
            </Button>
            <Button
              type="button"
              disabled={deletingId === item.id}
              onClick={() => onDelete(item.id)}
              className={`${iconButtonClassName} hover:border-danger/40 hover:text-danger`}
            >
              {deletingId === item.id ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-3.5 shrink-0" aria-hidden />
              )}
              <span className="sr-only">حذف</span>
            </Button>
            <div className="min-w-0 flex-1 truncate font-medium text-text-primary">
              {renderLabel(item)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function JobGradesSetupPanel({
  draftVersionId,
  draftFromBlank = false,
  onDraftMutated,
}: {
  draftVersionId?: string;
  draftFromBlank?: boolean;
  onDraftMutated?: () => Promise<void>;
} = {}) {
  const { companyId } = useCompany();
  const queryClient = useQueryClient();

  const draftContentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    enabled: Boolean(companyId && draftVersionId),
    queryFn: () => fetchDraftContent(companyId, draftVersionId!),
  });
  const [familyName, setFamilyName] = useState("");
  const [levelName, setLevelName] = useState("");
  const [levelRank, setLevelRank] = useState("1");
  const [error, setError] = useState("");
  const [familySearch, setFamilySearch] = useState("");
  const [levelSearch, setLevelSearch] = useState("");

  const [editingFamily, setEditingFamily] = useState<JobFamily | null>(null);
  const [editFamilyName, setEditFamilyName] = useState("");
  const [familyToDelete, setFamilyToDelete] = useState<JobFamily | null>(null);
  const [deletingFamilyId, setDeletingFamilyId] = useState<string | null>(null);

  const [editingLevel, setEditingLevel] = useState<JobLevel | null>(null);
  const [editLevelName, setEditLevelName] = useState("");
  const [editLevelRank, setEditLevelRank] = useState("1");
  const [levelToDelete, setLevelToDelete] = useState<JobLevel | null>(null);
  const [deletingLevelId, setDeletingLevelId] = useState<string | null>(null);

  const levelsQuery = useQuery({
    queryKey: ["company", companyId, "job-levels", draftVersionId ?? "live"],
    enabled: Boolean(companyId) && (!draftVersionId || Boolean(draftContentQuery.data)),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return draftContentQuery.data.jobLevels.map((row) => ({
          id: row.entityId,
          name: row.name,
          rank: row.rank,
          code: row.code ?? null,
        }));
      }
      return (await api.get<{ success: true; data: JobLevel[] }>("/company/job-levels"))
        .data.data;
    },
  });

  const familiesQuery = useQuery({
    queryKey: ["company", companyId, "job-families", draftVersionId ?? "live"],
    enabled: Boolean(companyId) && (!draftVersionId || Boolean(draftContentQuery.data)),
    queryFn: async () => {
      if (draftVersionId && draftContentQuery.data) {
        return draftContentQuery.data.jobFamilies.map((row) => ({
          id: row.entityId,
          name: row.name,
          code: row.code ?? null,
        }));
      }
      return (
        await api.get<{ success: true; data: JobFamily[] }>(
          "/company/job-families",
        )
      ).data.data;
    },
  });

  const families = familiesQuery.data ?? [];
  const levels = [...(levelsQuery.data ?? [])].sort((a, b) => a.rank - b.rank);
  const isReady = families.length > 0 && levels.length > 0;

  const familySearchNorm = familySearch.trim().toLowerCase();
  const filteredFamilies = useMemo(() => {
    if (!familySearchNorm) {
      return families;
    }
    return families.filter((family) =>
      family.name.toLowerCase().includes(familySearchNorm),
    );
  }, [families, familySearchNorm]);

  const levelSearchNorm = levelSearch.trim().toLowerCase();
  const filteredLevels = useMemo(() => {
    if (!levelSearchNorm) {
      return levels;
    }
    return levels.filter(
      (level) =>
        level.name.toLowerCase().includes(levelSearchNorm) ||
        String(level.rank).includes(levelSearchNorm),
    );
  }, [levels, levelSearchNorm]);

  const loadError =
    familiesQuery.isError || levelsQuery.isError
      ? getApiErrorMessage(
          familiesQuery.error ?? levelsQuery.error,
          "فهرست دسته شغلی یا سطح بارگذاری نشد.",
        )
      : "";

  const invalidateDraftCatalog = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    });
    await onDraftMutated?.();
  };

  const invalidateFamilies = () => {
    if (draftVersionId) {
      return invalidateDraftCatalog();
    }
    return queryClient.invalidateQueries({
      queryKey: ["company", companyId, "job-families"],
    });
  };

  const invalidateLevels = () => {
    if (draftVersionId) {
      return invalidateDraftCatalog();
    }
    return queryClient.invalidateQueries({
      queryKey: ["company", companyId, "job-levels"],
    });
  };

  const createFamily = useMutation({
    mutationFn: async () => {
      if (draftVersionId) {
        await createDraftJobFamily(companyId, draftVersionId, {
          name: familyName.trim(),
        });
        return;
      }
      await api.post("/company/job-families", { name: familyName.trim() });
    },
    onSuccess: async () => {
      toast.success("دسته شغلی ثبت شد.");
      setFamilyName("");
      setError("");
      await invalidateFamilies();
    },
    onError: (err) =>
      setError(getApiErrorMessage(err, "ثبت دسته شغلی ناموفق بود.")),
  });

  const createLevel = useMutation({
    mutationFn: async () => {
      if (draftVersionId) {
        await createDraftJobLevel(companyId, draftVersionId, {
          name: levelName.trim(),
          rank: Number(levelRank),
        });
        return;
      }
      await api.post("/company/job-levels", {
        name: levelName.trim(),
        rank: Number(levelRank),
      });
    },
    onSuccess: async () => {
      toast.success("سطح ثبت شد.");
      setLevelName("");
      setError("");
      await invalidateLevels();
    },
    onError: (err) => setError(getApiErrorMessage(err, "ثبت سطح ناموفق بود.")),
  });

  const updateFamily = useMutation({
    mutationFn: async () => {
      if (!editingFamily) return;
      if (draftVersionId) {
        throw new Error(
          "ویرایش نام دسته در پیش‌نویس پشتیبانی نمی‌شود؛ دسته را حذف و دوباره اضافه کنید.",
        );
      }
      await api.patch(
        `/company/job-families/${encodeURIComponent(editingFamily.id)}`,
        { name: editFamilyName.trim() },
      );
    },
    onSuccess: async () => {
      toast.success("دسته شغلی به‌روزرسانی شد.");
      setEditingFamily(null);
      setError("");
      await invalidateFamilies();
    },
    onError: (err) =>
      setError(getApiErrorMessage(err, "ویرایش دسته شغلی ناموفق بود.")),
  });

  const updateLevel = useMutation({
    mutationFn: async () => {
      if (!editingLevel) return;
      if (draftVersionId) {
        throw new Error(
          "ویرایش سطح در پیش‌نویس پشتیبانی نمی‌شود؛ سطح را حذف و دوباره اضافه کنید.",
        );
      }
      await api.patch(
        `/company/job-levels/${encodeURIComponent(editingLevel.id)}`,
        {
          name: editLevelName.trim(),
          rank: Number(editLevelRank),
        },
      );
    },
    onSuccess: async () => {
      toast.success("سطح به‌روزرسانی شد.");
      setEditingLevel(null);
      setError("");
      await invalidateLevels();
    },
    onError: (err) => setError(getApiErrorMessage(err, "ویرایش سطح ناموفق بود.")),
  });

  const removeFamily = useMutation({
    mutationFn: async (id: string) => {
      if (draftVersionId) {
        await deleteDraftJobFamily(companyId, draftVersionId, id);
        return;
      }
      await api.delete(`/company/job-families/${encodeURIComponent(id)}`);
    },
    onMutate: (id) => setDeletingFamilyId(id),
    onSuccess: async () => {
      toast.success("دسته شغلی حذف شد.");
      setFamilyToDelete(null);
      setError("");
      await invalidateFamilies();
    },
    onError: (err) => {
      setError(getApiErrorMessage(err, "حذف دسته شغلی ناموفق بود."));
    },
    onSettled: () => setDeletingFamilyId(null),
  });

  const removeLevel = useMutation({
    mutationFn: async (id: string) => {
      if (draftVersionId) {
        await deleteDraftJobLevel(companyId, draftVersionId, id);
        return;
      }
      await api.delete(`/company/job-levels/${encodeURIComponent(id)}`);
    },
    onMutate: (id) => setDeletingLevelId(id),
    onSuccess: async () => {
      toast.success("سطح حذف شد.");
      setLevelToDelete(null);
      setError("");
      await invalidateLevels();
    },
    onError: (err) => {
      setError(getApiErrorMessage(err, "حذف سطح ناموفق بود."));
    },
    onSettled: () => setDeletingLevelId(null),
  });

  const openEditFamily = (id: string) => {
    const family = families.find((f) => f.id === id);
    if (!family) return;
    setEditingFamily(family);
    setEditFamilyName(family.name);
    setError("");
  };

  const openEditLevel = (id: string) => {
    const level = levels.find((l) => l.id === id);
    if (!level) return;
    setEditingLevel(level);
    setEditLevelName(level.name);
    setEditLevelRank(String(level.rank));
    setError("");
  };

  const submitEditFamily = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editFamilyName.trim()) return;
    void updateFamily.mutate();
  };

  const submitEditLevel = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editLevelName.trim()) return;
    void updateLevel.mutate();
  };

  const familyMap = new Map(families.map((f) => [f.id, f]));
  const levelMap = new Map(levels.map((l) => [l.id, l]));

  return (
    <section
      className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      aria-labelledby="job-grades-setup-title"
    >
      <header className="space-y-2">
        <p className="text-xs font-semibold text-primary">
          گام ۱ — تنظیمات پایهٔ مشاغل
        </p>
        <h2 id="job-grades-setup-title" className="text-lg font-bold text-text-primary">
          دسته‌های شغلی و سطوح
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-text-secondary">
          قبل از تعریف هر شغل، دسته‌های مشترک نقش (دسته شغلی) و سطوح قابل‌استفاده را
          مشخص کنید. هر شغل واقعی را در گام بعد با انتخاب دسته و سطح در فرم «شغل
          جدید» ایجاد می‌کنید.
          {draftVersionId && draftFromBlank
            ? " در طراحی از صفر، دسته و سطح را خودتان در این نسخه ثبت کنید."
            : draftVersionId
              ? " در پیش‌نویس، دسته‌ها و سطوح ساختار فعال کپی می‌شوند؛ تغییرات فقط روی همین نسخه اثر دارد."
              : " در ساختار فعال، آن‌ها را یک‌بار در شرکت ثبت کنید."}
        </p>
      </header>

      <div className="mt-4 rounded-xl border border-primary/15 bg-primary-light/25 px-4 py-3 text-xs leading-6 text-text-primary">
        <span className="font-semibold">دسته شغلی</span> نقش مشترک را مشخص می‌کند؛{" "}
        <span className="font-semibold">سطح</span> درجهٔ همان نقش است (هم‌رده، نه
        رابطهٔ مدیریتی پست‌ها).
      </div>

      {!companyId ? (
        <p className="mt-4 text-sm text-text-secondary" role="status">
          شرکت فعال را از بالای صفحه انتخاب کنید.
        </p>
      ) : null}

      {loadError ? (
        <p
          className="mt-4 rounded-xl border border-warning/30 bg-warning-subtle px-3 py-2 text-xs leading-5 text-warning"
          role="alert"
        >
          {loadError}
        </p>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Tag className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-text-primary">دسته شغلی</h3>
              <p className="text-[11px] leading-4 text-text-secondary">
                دسته‌ای که چند شغل متفاوت می‌توانند به آن تعلق داشته باشند
              </p>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-text-secondary">
                ثبت‌شده در شرکت
              </p>
              {families.length > 0 ? (
                <span className="text-[11px] text-text-secondary">
                  {toFarsiNumber(String(families.length))} مورد
                </span>
              ) : null}
            </div>
            <Input
              value={familySearch}
              onChange={(event) => setFamilySearch(event.target.value)}
              placeholder="جستجو نام دسته شغلی…"
              className={`${inputClassName} mb-2`}
              aria-label="جستجو در دسته‌های شغلی"
            />
            <CatalogList
              items={filteredFamilies}
              isLoading={familiesQuery.isLoading}
              emptyLabel={
                familySearchNorm
                  ? "دسته‌ای با این جستجو پیدا نشد."
                  : "هنوز دسته‌ای ثبت نشده — یک نام بنویسید و افزودن را بزنید."
              }
              deletingId={deletingFamilyId}
              onEdit={openEditFamily}
              onDelete={(id) => {
                const family = familyMap.get(id);
                if (family) setFamilyToDelete(family);
              }}
              renderLabel={(item) => familyMap.get(item.id)?.name ?? ""}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="job-family-name"
              className="block text-sm font-medium text-text-primary"
            >
              افزودن دسته شغلی جدید
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="job-family-name"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="نام دسته شغلی"
                className={`${inputClassName} min-w-0 flex-1`}
              />
              <Button
                type="button"
                disabled={!familyName.trim() || createFamily.isPending}
                onClick={() => void createFamily.mutate()}
                className={addButtonClassName}
              >
                <Plus className="size-4 shrink-0" aria-hidden />
                افزودن
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
          <div className="flex items-center gap-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-700">
              <Layers className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-text-primary">سطوح</h3>
              <p className="text-[11px] leading-4 text-text-secondary">
                درجه‌هایی که هنگام ثبت شغل انتخاب می‌شوند
              </p>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-text-secondary">
                ثبت‌شده در شرکت
              </p>
              {levels.length > 0 ? (
                <span className="text-[11px] text-text-secondary">
                  {toFarsiNumber(String(levels.length))} مورد
                </span>
              ) : null}
            </div>
            <Input
              value={levelSearch}
              onChange={(event) => setLevelSearch(event.target.value)}
              placeholder="جستجو نام یا ترتیب سطح…"
              className={`${inputClassName} mb-2`}
              aria-label="جستجو در سطوح شغلی"
            />
            <CatalogList
              items={filteredLevels}
              isLoading={levelsQuery.isLoading}
              emptyLabel={
                levelSearchNorm
                  ? "سطحی با این جستجو پیدا نشد."
                  : "هنوز سطحی ثبت نشده."
              }
              deletingId={deletingLevelId}
              onEdit={openEditLevel}
              onDelete={(id) => {
                const level = levelMap.get(id);
                if (level) setLevelToDelete(level);
              }}
              renderLabel={(item) => {
                const level = levelMap.get(item.id);
                if (!level) return null;
                return (
                  <>
                    {level.name}
                    <span className="mr-1.5 text-xs font-normal text-text-secondary">
                      (ترتیب {toFarsiNumber(String(level.rank))})
                    </span>
                  </>
                );
              }}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="job-level-name"
              className="block text-sm font-medium text-text-primary"
            >
              افزودن سطح جدید
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="job-level-name"
                value={levelName}
                onChange={(e) => setLevelName(e.target.value)}
                placeholder="نام سطح"
                className={`${inputClassName} min-w-28 flex-1`}
              />
              <div className="w-full min-w-[7.5rem] flex-1 sm:w-auto sm:max-w-[8.5rem]">
                <label htmlFor="job-level-rank" className="sr-only">
                  ترتیب نمایش
                </label>
                <PersianNumberInput
                  id="job-level-rank"
                  min={0}
                  value={levelRank}
                  onValueChange={setLevelRank}
                  placeholder="ترتیب"
                  dir="ltr"
                  className={inputClassName}
                />
              </div>
              <Button
                type="button"
                disabled={!levelName.trim() || createLevel.isPending}
                onClick={() => void createLevel.mutate()}
                className={addButtonClassName}
              >
                <Plus className="size-4 shrink-0" aria-hidden />
                افزودن
              </Button>
            </div>
           
          </div>
        </div>
      </div>

      {isReady ? (
        <p
          className="mt-4 flex items-start gap-2 rounded-xl border border-success/30 bg-success/5 px-3 py-2.5 text-sm leading-6 text-text-primary"
          role="status"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          دسته و سطح آماده است. در بخش «گام ۲» پایین، با «شغل جدید» هر ترکیب مورد
          نیاز را ثبت کنید.
        </p>
      ) : (
        <p className="mt-4 text-xs leading-5 text-text-secondary">
          برای ادامه، حداقل یک دسته شغلی و یک سطح تعریف کنید.
        </p>
      )}

      {error ? (
        <p className="mt-3 text-xs text-danger" role="alert">
          {error}
        </p>
      ) : null}

      <Modal
        isOpen={Boolean(editingFamily)}
        title="ویرایش دسته شغلی"
        onClose={() => !updateFamily.isPending && setEditingFamily(null)}
        closeDisabled={updateFamily.isPending}
      >
        <form className="space-y-4" onSubmit={submitEditFamily}>
          <label className="block text-sm font-medium text-text-primary">
            نام دسته شغلی
            <Input
              value={editFamilyName}
              onChange={(e) => setEditFamilyName(e.target.value)}
              className={`${inputClassName} mt-2`}
              autoFocus
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              disabled={updateFamily.isPending}
              onClick={() => setEditingFamily(null)}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={!editFamilyName.trim() || updateFamily.isPending}
              className={addButtonClassName}
            >
              {updateFamily.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : null}
              ذخیره
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editingLevel)}
        title="ویرایش سطح"
        onClose={() => !updateLevel.isPending && setEditingLevel(null)}
        closeDisabled={updateLevel.isPending}
      >
        <form className="space-y-4" onSubmit={submitEditLevel}>
          <label className="block text-sm font-medium text-text-primary">
            نام سطح
            <Input
              value={editLevelName}
              onChange={(e) => setEditLevelName(e.target.value)}
              className={`${inputClassName} mt-2`}
              autoFocus
            />
          </label>
          <label className="block text-sm font-medium text-text-primary">
            ترتیب نمایش
            <PersianNumberInput
              min={0}
              value={editLevelRank}
              onValueChange={setEditLevelRank}
              dir="ltr"
              className={`${inputClassName} mt-2`}
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              disabled={updateLevel.isPending}
              onClick={() => setEditingLevel(null)}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              disabled={!editLevelName.trim() || updateLevel.isPending}
              className={addButtonClassName}
            >
              {updateLevel.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : null}
              ذخیره
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(familyToDelete)}
        title="حذف دسته شغلی"
        description={
          familyToDelete
            ? `آیا «${familyToDelete.name}» از فهرست دسته‌های شغلی حذف شود؟ اگر شغلی به این دسته وصل باشد، از انتخاب‌های جدید حذف می‌شود ولی در شغل‌های قبلی باقی می‌ماند.`
            : undefined
        }
        onClose={() => !removeFamily.isPending && setFamilyToDelete(null)}
        closeDisabled={removeFamily.isPending}
        children={null}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              disabled={removeFamily.isPending}
              onClick={() => setFamilyToDelete(null)}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={removeFamily.isPending}
              onClick={() =>
                familyToDelete && void removeFamily.mutate(familyToDelete.id)
              }
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-danger px-4 text-sm font-semibold text-white"
            >
              {removeFamily.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-4 shrink-0" aria-hidden />
              )}
              حذف
            </Button>
          </div>
        }
      />

      <Modal
        isOpen={Boolean(levelToDelete)}
        title="حذف سطح"
        description={
          levelToDelete
            ? `آیا «${levelToDelete.name}» حذف شود؟ اگر شغلی به این سطح وابسته باشد، حذف امکان‌پذیر نیست.`
            : undefined
        }
        onClose={() => !removeLevel.isPending && setLevelToDelete(null)}
        closeDisabled={removeLevel.isPending}
        children={null}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              disabled={removeLevel.isPending}
              onClick={() => setLevelToDelete(null)}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={removeLevel.isPending}
              onClick={() =>
                levelToDelete && void removeLevel.mutate(levelToDelete.id)
              }
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-danger px-4 text-sm font-semibold text-white"
            >
              {removeLevel.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-4 shrink-0" aria-hidden />
              )}
              حذف
            </Button>
          </div>
        }
      />
    </section>
  );
}