import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, Pencil, Plus } from "lucide-react";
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
} from "../ui/tableStyles";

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
                  <td className={dataTableBodyCellClassName}>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="h-8 gap-1 rounded-lg border border-border px-2 text-xs"
                      >
                        <Pencil className="size-3.5" />
                        ویرایش
                      </Button>
                      {row.status === "ACTIVE" ? (
                        <Button
                          type="button"
                          onClick={() => void deactivate(row)}
                          className="h-8 rounded-lg border border-border px-2 text-xs"
                        >
                          غیرفعال
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => void reactivate(row)}
                          className="h-8 rounded-lg border border-border px-2 text-xs"
                        >
                          فعال‌سازی
                        </Button>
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
                <Select
                  value={form.fromJobId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      fromJobId: event.target.value,
                    }))
                  }
                  className={selectClass}
                >
                  <option value="">انتخاب…</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="block text-sm font-medium">
                شغل مقصد
                <Select
                  value={form.toJobId}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      toJobId: event.target.value,
                    }))
                  }
                  className={selectClass}
                >
                  <option value="">انتخاب…</option>
                  {jobs
                    .filter((job) => job.id !== form.fromJobId)
                    .map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title}
                      </option>
                    ))}
                </Select>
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