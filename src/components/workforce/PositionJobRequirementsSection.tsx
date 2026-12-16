import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  parseLocalizedDigits,
  toFarsiNumber,
  toWesternDigits,
} from "../../utils/TofarsiNumber";
import { calendarTodayIso } from "../../utils/calendarToday";
import {
  POSITION_JOB_LINK_STATUS,
  POSITION_JOB_LINK_STATUS_LABELS,
  canEndPositionJobLinkValidity,
  resolvePositionJobLinkStatus,
  statusBadgeClassName,
} from "../../utils/positionJobLinkStatus";
import { Button } from "../ui/Button";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  rowActionButtonClassName,
  rowActionButtonDangerClassName,
  rowActionButtonPrimaryClassName,
} from "../ui/tableStyles";
import { Modal } from "../ui/Modal";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { formatPersianDate } from "../../utils/persianDate";

type LinkRow = {
  id: string;
  positionId: string;
  jobId: string;
  isPrimary: boolean;
  validFrom: string;
  validTo: string | null;
  lifecycleStatus?: "ACTIVE" | "EXPIRED" | "SCHEDULED";
  requiredExperience: number | null;
  allocationPercentage: string | number | null;
  description: string | null;
  position?: {
    id: string;
    title: string;
    positionCode?: string | null;
  } | null;
  job?: {
    id: string;
    title: string;
    code?: string | null;
  } | null;
};

type PositionOption = { id: string; title: string; positionCode?: string | null };
type JobOption = { id: string; title: string; code?: string | null };

type LinkFormState = {
  positionId: string;
  jobId: string;
  isPrimary: boolean;
  validFrom: string;
  validTo: string;
  requiredExperience: string;
  allocationPercentage: string;
  description: string;
};

const todayIso = calendarTodayIso;

const intervalsOverlap = (
  a: { validFrom: string; validTo: string | null },
  b: { validFrom: string; validTo: string | null },
): boolean => {
  const aEnd = a.validTo ?? "9999-12-31";
  const bEnd = b.validTo ?? "9999-12-31";
  return a.validFrom <= bEnd && b.validFrom <= aEnd;
};

const emptyForm = (): LinkFormState => ({
  positionId: "",
  jobId: "",
  isPrimary: false,
  validFrom: todayIso(),
  validTo: "",
  requiredExperience: "",
  allocationPercentage: "",
  description: "",
});

const formFromRow = (row: LinkRow): LinkFormState => ({
  positionId: row.positionId,
  jobId: row.jobId,
  isPrimary: row.isPrimary,
  validFrom: row.validFrom,
  validTo: row.validTo ?? "",
  requiredExperience:
    row.requiredExperience != null ? String(row.requiredExperience) : "",
  allocationPercentage:
    row.allocationPercentage != null && row.allocationPercentage !== ""
      ? String(row.allocationPercentage)
      : "",
  description: row.description ?? "",
});

const inputClass =
  "mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary";

export function PositionJobRequirementsSection({
  companyId,
}: {
  companyId: string;
}) {
  const queryClient = useQueryClient();
  const [includeHistory, setIncludeHistory] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editRow, setEditRow] = useState<LinkRow | null>(null);
  const [deactivateRow, setDeactivateRow] = useState<LinkRow | null>(null);
  const [hardDeleteRow, setHardDeleteRow] = useState<LinkRow | null>(null);
  const [reactivateRow, setReactivateRow] = useState<LinkRow | null>(null);
  const [form, setForm] = useState<LinkFormState>(emptyForm);
  const [formError, setFormError] = useState("");

  const linksQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "position-job-requirements",
      includeHistory ? "history" : "active",
    ],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: LinkRow[] }>(
          `/companies/${encodeURIComponent(companyId)}/position-job-requirements`,
          {
            params: includeHistory ? { includeHistory: true } : {},
          },
        )
      ).data.data,
  });

  const positionsQuery = useQuery({
    queryKey: ["company", companyId, "positions-options"],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: PositionOption[] }>(
          "/company/positions",
          { params: { page: 1, limit: 100, status: "ACTIVE" } },
        )
      ).data.data,
  });

  const jobsQuery = useQuery({
    queryKey: ["company", companyId, "jobs-options"],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: JobOption[] }>("/company/jobs", {
          params: { page: 1, limit: 100, status: "ACTIVE" },
        })
      ).data.data,
  });

  const invalidateLinks = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "position-job-requirements"],
    });
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "setup-progress"],
    });
  };

  const buildPayload = (state: LinkFormState, mode: "create" | "patch") => {
    const validFrom = toWesternDigits(state.validFrom).trim();
    const validTo = state.validTo.trim()
      ? toWesternDigits(state.validTo).trim()
      : null;
    if (validTo && validTo < validFrom) {
      throw new Error("تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.");
    }
    // validTo === validFrom: بازه خالی — از همان روز اعتبار ندارد (پایان فوری).

    const requiredExperience = state.requiredExperience.trim()
      ? parseLocalizedDigits(state.requiredExperience.trim())
      : null;
    if (
      requiredExperience != null &&
      (!Number.isFinite(requiredExperience) || requiredExperience < 0)
    ) {
      throw new Error("سابقهٔ موردنیاز باید عدد نامنفی باشد.");
    }

    const allocationPercentage = state.allocationPercentage.trim()
      ? parseLocalizedDigits(state.allocationPercentage.trim())
      : null;
    if (
      allocationPercentage != null &&
      (!Number.isFinite(allocationPercentage) ||
        allocationPercentage < 0 ||
        allocationPercentage > 100)
    ) {
      throw new Error("درصد تخصیص باید بین ۰ تا ۱۰۰ باشد.");
    }

    const description = state.description.trim() || null;

    if (mode === "create") {
      return {
        positionId: state.positionId,
        jobId: state.jobId,
        isPrimary: state.isPrimary,
        validFrom,
        validTo,
        requiredExperience,
        allocationPercentage,
        description,
      };
    }

    return {
      isPrimary: state.isPrimary,
      validFrom,
      validTo,
      requiredExperience,
      allocationPercentage,
      description,
    };
  };

  const assertNoDuplicatePair = (
    state: LinkFormState,
    rows: LinkRow[],
    excludeId?: string,
  ) => {
    const candidate = {
      validFrom: toWesternDigits(state.validFrom).trim(),
      validTo: state.validTo.trim()
        ? toWesternDigits(state.validTo).trim()
        : null,
    };
    const clash = rows.some(
      (row) =>
        row.id !== excludeId &&
        row.positionId === state.positionId &&
        row.jobId === state.jobId &&
        intervalsOverlap(candidate, row),
    );
    if (clash) {
      throw new Error(
        "این پست و شغل در بازهٔ انتخاب‌شده با ارتباط موجود هم‌پوشانی دارد.",
      );
    }
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      assertNoDuplicatePair(form, linksQuery.data ?? []);
      const body = buildPayload(form, "create");
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/position-job-requirements`,
        body,
      );
    },
    onSuccess: async () => {
      toast.success("ارتباط پست و شغل ثبت شد.");
      setCreateOpen(false);
      setForm(emptyForm());
      setFormError("");
      await invalidateLinks();
    },
    onError: (err) =>
      setFormError(getApiErrorMessage(err, "ثبت ارتباط ناموفق بود.")),
  });

  const patchMutation = useMutation({
    mutationFn: async () => {
      if (!editRow) {
        return;
      }
      assertNoDuplicatePair(form, linksQuery.data ?? [], editRow.id);
      const body = buildPayload(form, "patch");
      await api.patch(
        `/companies/${encodeURIComponent(companyId)}/position-job-requirements/${encodeURIComponent(editRow.id)}`,
        body,
      );
    },
    onSuccess: async () => {
      toast.success("ارتباط به‌روزرسانی شد.");
      setEditRow(null);
      setFormError("");
      await invalidateLinks();
    },
    onError: (err) =>
      setFormError(getApiErrorMessage(err, "ویرایش ارتباط ناموفق بود.")),
  });

  const deactivateMutation = useMutation({
    mutationFn: async () => {
      if (!deactivateRow) {
        return;
      }
      const validTo = todayIso();
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/position-job-requirements/${encodeURIComponent(deactivateRow.id)}/deactivate`,
        { validTo },
      );
    },
    onSuccess: async () => {
      const endedId = deactivateRow?.id;
      const validTo = todayIso();

      const activeKey = [
        "company",
        companyId,
        "position-job-requirements",
        "active",
      ] as const;
      const historyKey = [
        "company",
        companyId,
        "position-job-requirements",
        "history",
      ] as const;

      if (endedId) {
        queryClient.setQueryData<LinkRow[]>(activeKey, (prev) =>
          prev ? prev.filter((row) => row.id !== endedId) : prev,
        );
        queryClient.setQueryData<LinkRow[]>(historyKey, (prev) =>
          prev
            ? prev.map((row) =>
                row.id === endedId ? { ...row, validTo } : row,
              )
            : prev,
        );
      }

      toast.success("اعتبار ارتباط پایان یافت.");
      setDeactivateRow(null);
      await invalidateLinks();
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, "غیرفعال کردن ارتباط ناموفق بود.")),
  });

  const reactivateMutation = useMutation({
    mutationFn: async () => {
      if (!reactivateRow) {
        return;
      }
      await api.post(
        `/companies/${encodeURIComponent(companyId)}/position-job-requirements/${encodeURIComponent(reactivateRow.id)}/reactivate`,
        {},
      );
    },
    onSuccess: async () => {
      toast.success("ارتباط دوباره فعال شد.");
      setReactivateRow(null);
      await invalidateLinks();
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, "فعال‌سازی مجدد ناموفق بود.")),
  });

  const hardDeleteMutation = useMutation({
    mutationFn: async () => {
      if (!hardDeleteRow) {
        return;
      }
      await api.delete(
        `/companies/${encodeURIComponent(companyId)}/position-job-requirements/${encodeURIComponent(hardDeleteRow.id)}`,
      );
    },
    onSuccess: async () => {
      toast.success("ارتباط پست–شغل حذف شد.");
      setHardDeleteRow(null);
      await invalidateLinks();
    },
    onError: (err) =>
      toast.error(getApiErrorMessage(err, "حذف دائمی ارتباط ناموفق بود.")),
  });

  const rows = useMemo(() => linksQuery.data ?? [], [linksQuery.data]);
  const today = todayIso();
  const positionsWithoutActiveJobLink = useMemo(() => {
    const positions = positionsQuery.data ?? [];
  if (positions.length === 0) return [];
  const linkedToday = new Set<string>();
  for (const row of rows) {
    const status = resolvePositionJobLinkStatus(row, today);
    if (status === POSITION_JOB_LINK_STATUS.ACTIVE) {
      linkedToday.add(row.positionId);
    }
  }
  return positions.filter((p) => !linkedToday.has(p.id));
  }, [positionsQuery.data, rows, today]);
  const isLoading =
    linksQuery.isLoading || positionsQuery.isLoading || jobsQuery.isLoading;

  const openCreate = () => {
    setFormError("");
    setForm(emptyForm());
    setCreateOpen(true);
  };

  const openEdit = (row: LinkRow) => {
    setFormError("");
    setForm(formFromRow(row));
    setEditRow(row);
  };

  const renderFormFields = (mode: "create" | "edit") => (
    <div className="space-y-3">
      {mode === "create" ? (
        <>
          <label className="block text-sm font-medium text-text-primary">
            پست سازمانی
            <Select
              value={form.positionId}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, positionId: e.target.value }))
              }
              className={inputClass}
            >
              <option value="">انتخاب پست فعال…</option>
              {(positionsQuery.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-sm font-medium text-text-primary">
            شغل
            <Select
              value={form.jobId}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, jobId: e.target.value }))
              }
              className={inputClass}
            >
              <option value="">انتخاب شغل فعال…</option>
              {(jobsQuery.data ?? []).map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </Select>
          </label>
        </>
      ) : (
        <div className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-secondary">
          <p>
            <span className="font-medium text-text-primary">پست: </span>
            {editRow?.position?.title ?? editRow?.positionId}
          </p>
          <p className="mt-1">
            <span className="font-medium text-text-primary">شغل: </span>
            {editRow?.job?.title ?? editRow?.jobId}
          </p>
          <p className="mt-2 text-xs">
            پست و شغل پس از ثبت قابل تغییر نیست؛ برای جفت دیگر، ارتباط جدید بسازید.
          </p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-text-primary">
          شروع اعتبار
          <PersianDatePicker
            required
            value={form.validFrom}
            onChange={(validFrom) =>
              setForm((prev) => ({ ...prev, validFrom }))
            }
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium text-text-primary">
          پایان اعتبار (اختیاری)
          <PersianDatePicker
            value={form.validTo}
            onChange={(validTo) => setForm((prev) => ({ ...prev, validTo }))}
            className={inputClass}
          />
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-border bg-background px-3 py-3 text-sm">
        <Input
          type="checkbox"
          checked={form.isPrimary}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, isPrimary: e.target.checked }))
          }
          className="mt-0.5 size-4 rounded border-border"
        />
        <span>
          <span className="font-medium text-text-primary">شغل اصلی این پست</span>
          <span className="mt-1 block text-xs leading-5 text-text-secondary">
            در هر بازهٔ زمانی فقط یک شغل می‌تواند برای یک پست «اصلی» باشد. با
            علامت‌زدن این گزینه، ارتباط‌های اصلی هم‌پوشان قبلی به‌صورت خودکار
            غیراصلی می‌شوند.
          </span>
        </span>
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-text-primary">
          سابقهٔ موردنیاز (سال، اختیاری)
          <PersianNumberInput
            min={0}
            value={form.requiredExperience}
            onValueChange={(value) =>
              setForm((prev) => ({
                ...prev,
                requiredExperience: value,
              }))
            }
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium text-text-primary">
          درصد تخصیص (۰–۱۰۰، اختیاری)
          <PersianNumberInput
            min={0}
            max={100}
            decimal
            step={0.1}
            value={form.allocationPercentage}
            onValueChange={(value) =>
              setForm((prev) => ({
                ...prev,
                allocationPercentage: value,
              }))
            }
            className={inputClass}
          />
        </label>
      </div>

      <label className="block text-sm font-medium text-text-primary">
        توضیح (اختیاری)
        <Textarea
          value={form.description}
          onChange={(e) =>
            setForm((prev) => ({ ...prev, description: e.target.value }))
          }
          rows={3}
          className="mt-2 w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm"
        />
      </label>

      {formError ? (
        <p className="text-sm text-danger" role="alert">
          {formError}
        </p>
      ) : null}
    </div>
  );

  const trySubmitCreate = () => {
    try {
      buildPayload(form, "create");
      setFormError("");
      void createMutation.mutate();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "ورودی نامعتبر است.");
    }
  };

  const trySubmitPatch = () => {
    try {
      buildPayload(form, "patch");
      setFormError("");
      void patchMutation.mutate();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "ورودی نامعتبر است.");
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-4 text-sm leading-6 text-text-secondary">
        در این بخش مشخص می‌کنید هر پست سازمانی با چه شغل‌هایی قابل پر شدن است.
        این تنظیم به‌تنهایی کارمندی را به پست یا شغل منتسب نمی‌کند.
      </div>

      {positionsWithoutActiveJobLink.length > 0 ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-text-secondary">
          <p className="font-semibold text-text-primary">
            {toFarsiNumber(positionsWithoutActiveJobLink.length)} پست
            بدون ارتباط شغل فعال
          </p>
          <p className="mt-1 text-xs leading-5">
            این پست‌ها در بازهٔ امروز به هیچ شغلی متصل نیستند؛ برای اعتبارسنجی
            انتساب کارمند، ارتباط پست–شغل اضافه کنید (جدا از انتساب واقعی شغل به
            پرسنل).
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {positionsWithoutActiveJobLink.slice(0, 12).map((p) => (
              <li
                key={p.id}
                className="rounded-lg border border-border bg-surface px-2 py-1 text-xs"
              >
                {p.title}
              </li>
            ))}
            {positionsWithoutActiveJobLink.length > 12 ? (
              <li className="text-xs text-text-secondary">
                و {toFarsiNumber(positionsWithoutActiveJobLink.length - 12)} پست دیگر…
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
          <Input
            type="checkbox"
            checked={includeHistory}
            onChange={(e) => setIncludeHistory(e.target.checked)}
            className="size-4 rounded border-border"
          />
          نمایش تاریخچه ارتباط‌ها
        </label>
        <Button
          type="button"
          onClick={openCreate}
          className="h-10 gap-2 rounded-xl bg-primary px-4 text-sm text-white"
        >
          <Plus className="size-4" />
          ارتباط جدید
        </Button>
      </div>

      {linksQuery.isError ? (
        <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {getApiErrorMessage(
            linksQuery.error,
            "بارگذاری ارتباط‌های پست–شغل ناموفق بود.",
          )}
        </p>
      ) : null}

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          <LoaderCircle className="size-4 animate-spin" />
          در حال بارگذاری…
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-secondary">
          هنوز ارتباط پست–شغل ثبت نشده است. برای اعتبارسنجی پروفایل کارمند،
          حداقل یک جفت پست و شغل فعال تعریف کنید.
        </p>
      ) : (
        <div className="data-table-viewport w-full max-w-full rounded-2xl border border-border bg-surface">
          <table className={`min-w-[40rem] ${dataTableClassName}`}>
            <thead className="border-b border-border bg-background text-xs text-text-secondary">
              <tr>
                <th
                  scope="col"
                  className={`min-w-[11rem] whitespace-nowrap ${dataTableHeadCellClassName}`}
                >
                  پست
                </th>
                <th
                  scope="col"
                  className={`min-w-[11rem] whitespace-nowrap ${dataTableHeadCellClassName}`}
                >
                  شغل
                </th>
                <th
                  scope="col"
                  className={`min-w-[14rem] whitespace-nowrap ${dataTableHeadCellClassName}`}
                >
                  <span className="block">بازه اعتبار</span>
                </th>
                <th
                  scope="col"
                  className={`min-w-[9rem] whitespace-nowrap ${dataTableHeadCellClassName}`}
                >
                  <span className="block">وضعیت (امروز)</span>
                </th>
                <th
                  scope="col"
                  className={`min-w-[7.5rem] whitespace-nowrap ${dataTableHeadCellClassName}`}
                >
                  عملیات
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => {
                const lifecycleStatus =
                  row.lifecycleStatus ?? resolvePositionJobLinkStatus(row, today);
                const showEndValidity =
                  lifecycleStatus === POSITION_JOB_LINK_STATUS.ACTIVE &&
                  canEndPositionJobLinkValidity(row, today);
                return (
                  <tr key={row.id}>
                    <td className={`min-w-[11rem] ${dataTableBodyCellClassName}`}>
                      <div className="break-words font-semibold text-text-primary">
                        {row.position?.title ?? row.positionId}
                      </div>
                    </td>
                    <td className={`min-w-[11rem] ${dataTableBodyCellClassName}`}>
                      <div className="break-words font-medium text-text-primary">
                        {row.job?.title ?? row.jobId}
                      </div>
                    </td>
                    <td
                      className={`min-w-[14rem] whitespace-nowrap text-text-secondary ${dataTableBodyCellClassName}`}
                    >
                      <span>از {formatPersianDate(row.validFrom) || "—"}</span>
                      <span className="mx-1">تا</span>
                      <span>
                        {row.validTo
                          ? formatPersianDate(row.validTo)
                          : "نامحدود"}
                      </span>
                    </td>
                    <td className={`min-w-[9rem] ${dataTableBodyCellClassName}`}>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusBadgeClassName(lifecycleStatus)}`}
                      >
                        {POSITION_JOB_LINK_STATUS_LABELS[lifecycleStatus]}
                      </span>
                    </td>
                    <td className={`min-w-[14rem] ${dataTableBodyCellClassName} table-actions-cell`}>
                      <div className="table-actions inline-flex min-w-max items-center justify-center gap-1.5">
                        <Button
                          type="button"
                          onClick={() => openEdit(row)}
                          className={`${rowActionButtonClassName} shrink-0`}
                        >
                          <Pencil className="size-3.5 shrink-0" aria-hidden />
                          ویرایش
                        </Button>
                        {showEndValidity ? (
                          <Button
                            type="button"
                            onClick={() => setDeactivateRow(row)}
                            className={`${rowActionButtonClassName} shrink-0`}
                          >
                            پایان اعتبار
                          </Button>
                        ) : null}
                        {lifecycleStatus === POSITION_JOB_LINK_STATUS.EXPIRED ? (
                          <Button
                            type="button"
                            onClick={() => setReactivateRow(row)}
                            className={`${rowActionButtonPrimaryClassName} w-full`}
                          >
                            <RotateCcw className="size-3.5 shrink-0" aria-hidden />
                            فعال‌سازی مجدد
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          onClick={() => setHardDeleteRow(row)}
                          className={`${rowActionButtonDangerClassName} shrink-0`}
                        >
                          <Trash2 className="size-3.5 shrink-0" aria-hidden />
                          حذف دائمی
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={createOpen}
        title="ارتباط جدید پست و شغل"
        description="پست و شغل فعال را انتخاب کنید و در صورت نیاز بازه و شغل اصلی را مشخص کنید."
        onClose={() => !createMutation.isPending && setCreateOpen(false)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={
                !form.positionId || !form.jobId || createMutation.isPending
              }
              onClick={trySubmitCreate}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              {createMutation.isPending ? "در حال ذخیره…" : "ذخیره"}
            </Button>
          </>
        }
      >
        {renderFormFields("create")}
      </Modal>

      <Modal
        isOpen={editRow !== null}
        title="ویرایش ارتباط پست و شغل"
        description="بازه اعتبار، وضعیت اصلی و سایر جزئیات قابل تغییر است."
        onClose={() => !patchMutation.isPending && setEditRow(null)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setEditRow(null)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={patchMutation.isPending}
              onClick={trySubmitPatch}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              {patchMutation.isPending ? "در حال ذخیره…" : "ذخیره تغییرات"}
            </Button>
          </>
        }
      >
        {renderFormFields("edit")}
      </Modal>

      <Modal
        isOpen={deactivateRow !== null}
        title="پایان اعتبار ارتباط پست–شغل"
        description="تاریخ پایان اعتبار ثبت می‌شود؛ رکورد تاریخی حفظ می‌شود و از این تاریخ دیگر در بازهٔ فعال نیست. این عمل حذف دائمی نیست."
        onClose={() => !deactivateMutation.isPending && setDeactivateRow(null)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setDeactivateRow(null)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={deactivateMutation.isPending}
              onClick={() => void deactivateMutation.mutate()}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              {deactivateMutation.isPending ? "در حال ثبت…" : "تأیید پایان اعتبار"}
            </Button>
          </>
        }
      >
        {deactivateRow ? (
          <p className="text-sm leading-6 text-text-secondary">
            اعتبار ارتباط{" "}
            <span className="font-medium text-text-primary">
              {deactivateRow.position?.title}
            </span>{" "}
            با شغل{" "}
            <span className="font-medium text-text-primary">
              {deactivateRow.job?.title}
            </span>{" "}
            از امروز (
            <span className="font-medium text-text-primary">
              {formatPersianDate(todayIso())}
            </span>
            ) پایان می‌یابد و در فهرست فعال دیده نمی‌شود. برای مشاهده در تاریخچه،
            گزینهٔ «نمایش تاریخچه ارتباط‌ها» را روشن کنید.
          </p>
        ) : null}
      </Modal>

      <Modal
        isOpen={reactivateRow !== null}
        title="فعال‌سازی مجدد ارتباط"
        description="تاریخ پایان اعتبار حذف می‌شود و ارتباط دوباره بدون تاریخ پایان (نامحدود) فعال می‌شود. قوانین هم‌پوشانی و شغل اصلی بررسی می‌شوند."
        onClose={() => !reactivateMutation.isPending && setReactivateRow(null)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setReactivateRow(null)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={reactivateMutation.isPending}
              onClick={() => void reactivateMutation.mutate()}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              {reactivateMutation.isPending ? "در حال فعال‌سازی…" : "فعال‌سازی مجدد"}
            </Button>
          </>
        }
      >
        {reactivateRow ? (
          <p className="text-sm text-text-secondary">
            ارتباط{" "}
            <span className="font-medium text-text-primary">
              {reactivateRow.position?.title}
            </span>{" "}
            و شغل{" "}
            <span className="font-medium text-text-primary">
              {reactivateRow.job?.title}
            </span>{" "}
            دوباره فعال شود؟
          </p>
        ) : null}
      </Modal>

      <Modal
        isOpen={hardDeleteRow !== null}
        title="حذف دائمی ارتباط پست–شغل"
        description="رکورد از پایگاه‌داده پاک می‌شود و قابل بازگشت نیست."
        onClose={() => !hardDeleteMutation.isPending && setHardDeleteRow(null)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setHardDeleteRow(null)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={hardDeleteMutation.isPending}
              onClick={() => void hardDeleteMutation.mutate()}
              className="h-10 rounded-xl bg-danger px-4 text-sm text-white"
            >
              {hardDeleteMutation.isPending ? "در حال حذف…" : "حذف دائمی"}
            </Button>
          </>
        }
      >
        {hardDeleteRow ? (
          <p className="text-sm text-text-secondary">
            ارتباط{" "}
            <span className="font-medium text-text-primary">
              {hardDeleteRow.position?.title}
            </span>{" "}
            و شغل{" "}
            <span className="font-medium text-text-primary">
              {hardDeleteRow.job?.title}
            </span>{" "}
            برای همیشه حذف شود؟
          </p>
        ) : null}
      </Modal>
    </div>
  );
}