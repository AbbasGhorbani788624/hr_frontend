import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LoaderCircle, Pencil, Plus, Power, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import {
  fetchJobCareerPaths,
  type JobCareerPathRecord,
  type JobCareerPathType,
} from "../../lib/jobCareerPathFetch";
import { fetchAllActiveJobs } from "../../lib/orgCatalogFetch";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../ui/tableStyles";
import { TableActionButton } from "../ui/TableActionButton";
import { SearchableCompanyCatalogSelect } from "../filters/SearchableCompanyCatalogSelect";

const pathTypeLabels: Record<JobCareerPathType, string> = {
  VERTICAL: "عمودی",
  HORIZONTAL: "افقی",
  TRANSITION: "انتقال مسیر",
};

const selectClass =
  "mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm";

type FormState = {
  fromJobId: string;
  toJobId: string;
  pathType: JobCareerPathType;
  description: string;
  transitionConditions: string;
};

const emptyForm = (): FormState => ({
  fromJobId: "",
  toJobId: "",
  pathType: "VERTICAL",
  description: "",
  transitionConditions: "",
});

export function JobCareerPathsSection() {
  const [paths, setPaths] = useState<JobCareerPathRecord[]>([]);
  const [jobs, setJobs] = useState<{ id: string; title: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "ACTIVE" | "INACTIVE">(
    "ACTIVE",
  );
  const [modal, setModal] = useState<
    null | { mode: "create" } | { mode: "edit"; row: JobCareerPathRecord }
  >(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [pathRows, jobRows] = await Promise.all([
        fetchJobCareerPaths(
          statusFilter ? { status: statusFilter } : undefined,
        ),
        fetchAllActiveJobs(),
      ]);
      setPaths(pathRows);
      setJobs(jobRows.map((job) => ({ id: job.id, title: job.title })));
    } catch (error) {
      setLoadError(
        getApiErrorMessage(error, "فهرست مسیرهای شغلی دریافت نشد."),
      );
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setForm(emptyForm());
    setFormError("");
    setModal({ mode: "create" });
  };

  const openEdit = (row: JobCareerPathRecord) => {
    setForm({
      fromJobId: row.fromJobId,
      toJobId: row.toJobId,
      pathType: row.pathType,
      description: row.description ?? "",
      transitionConditions: row.transitionConditions ?? "",
    });
    setFormError("");
    setModal({ mode: "edit", row });
  };

  const save = async () => {
    if (modal?.mode === "create") {
      if (!form.fromJobId || !form.toJobId) {
        setFormError("شغل مبدأ و مقصد را انتخاب کنید.");
        return;
      }
      if (form.fromJobId === form.toJobId) {
        setFormError("مبدأ و مقصد نمی‌توانند یکسان باشند.");
        return;
      }
    }

    setIsSaving(true);
    setFormError("");
    try {
      if (modal?.mode === "create") {
        await api.post("/company/job-career-paths", {
          fromJobId: form.fromJobId,
          toJobId: form.toJobId,
          pathType: form.pathType,
          description: form.description.trim() || null,
          transitionConditions: form.transitionConditions.trim() || null,
        });
        toast.success("مسیر شغلی ثبت شد.");
      } else if (modal?.mode === "edit") {
        await api.patch(`/company/job-career-paths/${modal.row.id}`, {
          description: form.description.trim() || null,
          transitionConditions: form.transitionConditions.trim() || null,
        });
        toast.success("مسیر شغلی به‌روزرسانی شد.");
      }
      setModal(null);
      await load();
    } catch (error) {
      setFormError(getApiErrorMessage(error, "ذخیره مسیر شغلی ناموفق بود."));
    } finally {
      setIsSaving(false);
    }
  };

  const deactivate = async (row: JobCareerPathRecord) => {
    try {
      await api.patch(`/company/job-career-paths/${row.id}`, {
        status: "INACTIVE",
      });
      toast.success("مسیر غیرفعال شد.");
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "غیرفعال‌سازی ناموفق بود."));
    }
  };

  const reactivate = async (row: JobCareerPathRecord) => {
    try {
      await api.patch(`/company/job-career-paths/${row.id}`, {
        status: "ACTIVE",
      });
      toast.success("مسیر فعال شد.");
      await load();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "فعال‌سازی ناموفق بود."));
    }
  };

  const fromJobLabel = useMemo(
    () => jobs.find((job) => job.id === form.fromJobId)?.title,
    [jobs, form.fromJobId],
  );
  const toJobLabel = useMemo(
    () => jobs.find((job) => job.id === form.toJobId)?.title,
    [jobs, form.toJobId],
  );
  const toJobExcludeIds = useMemo(
    () => (form.fromJobId ? new Set([form.fromJobId]) : undefined),
    [form.fromJobId],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-text-primary">مسیرهای پیشرفت شغلی</h2>
          <p className="text-xs leading-5 text-text-secondary">
            تغییر شغل کارمند فقط در صورت وجود مسیر فعال بین شغل فعلی و مقصد مجاز
            است.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value as typeof statusFilter)
            }
            className="h-9 rounded-xl border border-border bg-background px-3 text-xs"
          >
            <option value="ACTIVE">فعال</option>
            <option value="INACTIVE">غیرفعال</option>
            <option value="">همه</option>
          </Select>
          <Button
            type="button"
            onClick={openCreate}
            className="inline-flex h-9 items-center gap-1 rounded-xl bg-primary px-3 text-xs text-white"
          >
            <Plus className="size-4" />
            مسیر جدید
          </Button>
        </div>
      </div>

      {isLoading ? (
        <LoaderCircle className="size-6 animate-spin text-primary" />
      ) : loadError ? (
        <p className="text-sm text-danger">{loadError}</p>
      ) : paths.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center">
          <p className="text-sm font-semibold text-text-primary">
            هنوز مسیر شغلی ثبت نشده است.
          </p>
          <p className="mt-2 text-xs leading-6 text-text-secondary">
            با دکمهٔ «مسیر جدید» اولین مسیر پیشرفت را بین دو شغل تعریف کنید.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className={dataTableClassName}>
            <thead>
              <tr>
                <th className={dataTableHeadCellClassName}>از شغل</th>
                <th className={dataTableHeadCellClassName}>به شغل</th>
                <th className={dataTableHeadCellClassName}>نوع</th>
                <th className={dataTableHeadCellClassName}>وضعیت</th>
                <th className={dataTableHeadCellClassName}>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {paths.map((row) => (
                <tr key={row.id} className="border-t border-border">
                  <td className={dataTableBodyCellClassName}>
                    {row.fromJob.title}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {row.toJob.title}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {pathTypeLabels[row.pathType]}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {row.status === "ACTIVE" ? "فعال" : "غیرفعال"}
                  </td>
                  <td className={`${dataTableBodyCellClassName} table-actions-cell`}>
                    <div className={tableActionsClassName}>
                      <TableActionButton
                        icon={Pencil}
                        label="ویرایش مسیر شغلی"
                        tone="primary"
                        onClick={() => openEdit(row)}
                      />
                      {row.status === "ACTIVE" ? (
                        <TableActionButton
                          icon={Power}
                          label="غیرفعال‌سازی مسیر شغلی"
                          tone="warning"
                          onClick={() => void deactivate(row)}
                        />
                      ) : (
                        <TableActionButton
                          icon={RotateCcw}
                          label="فعال‌سازی مجدد مسیر شغلی"
                          tone="success"
                          onClick={() => void reactivate(row)}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modal !== null}
        title={modal?.mode === "create" ? "مسیر شغلی جدید" : "ویرایش مسیر شغلی"}
        onClose={() => !isSaving && setModal(null)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setModal(null)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={isSaving}
              onClick={() => void save()}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              ذخیره
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {modal?.mode === "create" ? (
            <>
              <label className="block text-sm font-medium">
                شغل مبدأ
                <div className="mt-2">
                  <SearchableCompanyCatalogSelect
                    kind="job"
                    value={form.fromJobId}
                    selectedLabel={fromJobLabel}
                    emptyLabel="انتخاب…"
                    searchPlaceholder="جستجو نام شغل…"
                    className="h-10"
                    onChange={(id) =>
                      setForm((current) => ({
                        ...current,
                        fromJobId: id,
                        ...(current.toJobId === id
                          ? { toJobId: "" }
                          : null),
                      }))
                    }
                  />
                </div>
              </label>
              <label className="block text-sm font-medium">
                شغل مقصد
                <div className="mt-2">
                  <SearchableCompanyCatalogSelect
                    kind="job"
                    value={form.toJobId}
                    selectedLabel={toJobLabel}
                    excludeIds={toJobExcludeIds}
                    emptyLabel="انتخاب…"
                    searchPlaceholder="جستجو نام شغل…"
                    className="h-10"
                    onChange={(id) =>
                      setForm((current) => ({
                        ...current,
                        toJobId: id,
                      }))
                    }
                  />
                </div>
              </label>
              <label className="block text-sm font-medium">
                نوع مسیر
                <Select
                  value={form.pathType}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      pathType: event.target.value as JobCareerPathType,
                    }))
                  }
                  className={selectClass}
                >
                  {(
                    Object.keys(pathTypeLabels) as JobCareerPathType[]
                  ).map((type) => (
                    <option key={type} value={type}>
                      {pathTypeLabels[type]}
                    </option>
                  ))}
                </Select>
              </label>
            </>
          ) : modal?.mode === "edit" ? (
            <p className="text-sm text-text-secondary">
              {modal.row.fromJob.title} → {modal.row.toJob.title} (
              {pathTypeLabels[modal.row.pathType]})
            </p>
          ) : null}
          <label className="block text-sm font-medium">
            توضیحات
            <Textarea
              rows={2}
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-sm font-medium">
            شرایط انتقال
            <Textarea
              rows={2}
              value={form.transitionConditions}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  transitionConditions: event.target.value,
                }))
              }
              className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </label>
          {formError ? (
            <p className="text-sm text-danger" role="alert">
              {formError}
            </p>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}