import { Select } from "../ui/Select";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import {
  jobAssignmentStatusLabel,
  positionAssignmentStatusLabel,
} from "./assignmentStatusLabels";
import {
  fetchAllActiveDepartments,
  fetchAllActiveJobs,
  fetchAllActivePositions,
} from "../../lib/orgCatalogFetch";
import { formatPersianDate } from "../../utils/persianDate";
import { fetchAllowedTargetJobIds } from "../../lib/jobCareerPathFetch";

type PositionAssignment = {
  id: string;
  positionId: string;
  workDepartmentId: string | null;
  status: string;
  startDate: string;
  endDate: string | null;
  isPrimary: boolean;
  position?: { title: string; departmentId?: string | null } | null;
  workDepartment?: { name: string } | null;
};

type JobAssignment = {
  id: string;
  jobId: string;
  status: string;
  startDate: string;
  endDate: string | null;
  isPrimary: boolean;
  job?: { title: string } | null;
};

const selectClass =
  "mt-2 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function AdminEmployeeAssignmentsPanel({
  companyId,
  employeeId,
}: {
  companyId: string;
  employeeId: string;
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState("");

  const [positionModal, setPositionModal] = useState<
    | null
    | { mode: "create" }
    | { mode: "edit"; row: PositionAssignment }
    | { mode: "replace"; row: PositionAssignment }
  >(null);
  const [positionId, setPositionId] = useState("");
  const [workDepartmentId, setWorkDepartmentId] = useState("");
  const [startDate, setStartDate] = useState(todayIso);

  const [jobModal, setJobModal] = useState<
    null | { mode: "create" } | { mode: "replace"; row: JobAssignment }
  >(null);
  const [jobId, setJobId] = useState("");
  const [jobStartDate, setJobStartDate] = useState(todayIso);
  const [allowedJobTargetIds, setAllowedJobTargetIds] = useState<Set<string>>(
    new Set(),
  );

  const invalidateOrg = async () => {
    await queryClient.invalidateQueries({
      queryKey: ["company", companyId, "employee", employeeId],
    });
    await queryClient.invalidateQueries({
      queryKey: [
        "company",
        companyId,
        "employee-effective-competencies",
        employeeId,
      ],
    });
  };

  const listQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "employee",
      employeeId,
      "position-assignments",
    ],
    queryFn: async () =>
      (
        await api.get<{ success: true; data: PositionAssignment[] }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/position-assignments`,
        )
      ).data.data,
  });

  const jobListQuery = useQuery({
    queryKey: ["company", companyId, "employee", employeeId, "job-assignments"],
    queryFn: async () =>
      (
        await api.get<{ success: true; data: JobAssignment[] }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/job-assignments`,
        )
      ).data.data,
  });

  const catalogsQuery = useQuery({
    queryKey: ["company", companyId, "org-catalogs", "assignments"],
    queryFn: async () => ({
      jobs: await fetchAllActiveJobs(),
      positions: await fetchAllActivePositions(),
      departments: await fetchAllActiveDepartments(companyId),
    }),
  });

  const openPositionCreate = () => {
    setError("");
    setPositionId("");
    setWorkDepartmentId("");
    setStartDate(todayIso());
    setPositionModal({ mode: "create" });
  };

  const openPositionEdit = (row: PositionAssignment) => {
    setError("");
    setWorkDepartmentId(row.workDepartmentId ?? "");
    setStartDate(row.startDate);
    setPositionModal({ mode: "edit", row });
  };

  const openPositionReplace = (row: PositionAssignment) => {
    setError("");
    setPositionId(row.positionId);
    setWorkDepartmentId(row.workDepartmentId ?? "");
    setStartDate(todayIso());
    setPositionModal({ mode: "replace", row });
  };

  const savePositionMutation = useMutation({
    mutationFn: async () => {
      if (!positionModal) return;
      if (positionModal.mode === "create") {
        await api.post(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/position-assignments`,
          {
            positionId,
            workDepartmentId: workDepartmentId || null,
            startDate,
            isPrimary: true,
            assignmentType: "PRIMARY",
          },
        );
        return;
      }
      if (positionModal.mode === "edit") {
        await api.patch(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/position-assignments/${encodeURIComponent(positionModal.row.id)}`,
          {
            workDepartmentId: workDepartmentId || null,
            startDate,
          },
        );
        return;
      }
      if (positionModal.mode === "replace") {
        if (positionModal.row.status === "ACTIVE") {
          await api.post(
            `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/position-assignments/${encodeURIComponent(positionModal.row.id)}/end`,
            { endDate: startDate },
          );
        }
        await api.post(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/position-assignments`,
          {
            positionId,
            workDepartmentId: workDepartmentId || null,
            startDate,
            isPrimary: true,
            assignmentType: "PRIMARY",
          },
        );
      }
    },
    onSuccess: async () => {
      toast.success("انتساب پست ذخیره شد.");
      setPositionModal(null);
      await listQuery.refetch();
      await invalidateOrg();
    },
    onError: (err) =>
      setError(getApiErrorMessage(err, "عملیات پست ناموفق بود.")),
  });

  const openJobCreate = () => {
    setError("");
    setJobId("");
    setJobStartDate(todayIso());
    setJobModal({ mode: "create" });
  };

  const openJobReplace = (row: JobAssignment) => {
    setError("");
    setJobId("");
    setJobStartDate(todayIso());
    setAllowedJobTargetIds(new Set());
    setJobModal({ mode: "replace", row });
    void fetchAllowedTargetJobIds(row.jobId)
      .then((ids) => setAllowedJobTargetIds(ids))
      .catch((err) =>
        setError(getApiErrorMessage(err, "مسیرهای مجاز شغل دریافت نشد.")),
      );
  };

  const saveJobMutation = useMutation({
    mutationFn: async () => {
      if (!jobModal) return;
      if (jobModal.mode === "create") {
        await api.post(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/job-assignments`,
          { jobId, startDate: jobStartDate, isPrimary: true, status: "ACTIVE" },
        );
        return;
      }
      if (jobModal.mode === "replace" && jobModal.row.status === "ACTIVE") {
        await api.post(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/job-assignments/${encodeURIComponent(jobModal.row.id)}/change`,
          {
            newJobId: jobId,
            effectiveDate: jobStartDate,
            isPrimary: jobModal.row.isPrimary,
          },
        );
      }
    },
    onSuccess: async () => {
      toast.success("انتساب شغل ذخیره شد.");
      setJobModal(null);
      await jobListQuery.refetch();
      await invalidateOrg();
    },
    onError: (err) =>
      setError(getApiErrorMessage(err, "عملیات شغل ناموفق بود.")),
  });

  const jobs = catalogsQuery.data?.jobs ?? [];
  const jobSelectOptions =
    jobModal?.mode === "replace"
      ? jobs.filter(
          (job) =>
            job.id !== jobModal.row.jobId && allowedJobTargetIds.has(job.id),
        )
      : jobs;
  const positions = catalogsQuery.data?.positions ?? [];
  const departments = catalogsQuery.data?.departments ?? [];
  const departmentNameById = new Map(departments.map((d) => [d.id, d.name]));

  const positionRows = listQuery.data ?? [];
  const jobRows = jobListQuery.data ?? [];

  const { activePosition, positionHistory } = useMemo(() => {
    const active =
      positionRows.find((row) => row.status === "ACTIVE") ?? null;
    const history = positionRows.filter((row) => row.id !== active?.id);
    return { activePosition: active, positionHistory: history };
  }, [positionRows]);

  const { activeJob, jobHistory } = useMemo(() => {
    const active = jobRows.find((row) => row.status === "ACTIVE") ?? null;
    const history = jobRows.filter((row) => row.id !== active?.id);
    return { activeJob: active, jobHistory: history };
  }, [jobRows]);

  const workUnitLabel = (row: PositionAssignment) => {
    if (row.workDepartment?.name) return row.workDepartment.name;
    if (row.workDepartmentId === null || row.workDepartmentId === undefined) {
      const deptId = row.position?.departmentId;
      if (deptId && departmentNameById.has(deptId)) {
        return `${departmentNameById.get(deptId)} (واحد ساختاری پست)`;
      }
      return "واحد سازمانی مشخص نشده";
    }
    return "—";
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-bold text-text-primary">
          انتساب پست و واحد سازمانی
        </h2>
        <p className="text-xs leading-5 text-text-secondary">
          هر کارمند فقط یک پست فعال دارد. برای تغییر پست، سابقهٔ قبلی با تاریخ
          پایان در سیستم باقی می‌ماند.
        </p>
        {!activePosition ? (
          <Button
            type="button"
            onClick={openPositionCreate}
            className="h-9 gap-1 rounded-xl bg-primary px-3 text-xs text-white"
          >
            <Plus className="size-4" />
            تعیین پست
          </Button>
        ) : null}
        {listQuery.isLoading ? (
          <LoaderCircle className="size-5 animate-spin" />
        ) : (
          <div className="space-y-3 text-sm">
            {activePosition ? (
              <div className="rounded-xl border border-primary/30 bg-primary/5 px-3 py-2">
                <div className="mb-1 text-xs font-semibold text-primary">
                  پست فعال
                </div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-text-primary">
                      {activePosition.position?.title ??
                        activePosition.positionId}
                    </div>
                    <div className="text-xs text-text-secondary">
                      واحد سازمانی: {workUnitLabel(activePosition)} — از{" "}
                      {formatPersianDate(activePosition.startDate)} — وضعیت:{" "}
                      {positionAssignmentStatusLabel(activePosition.status)}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <Button
                      type="button"
                      onClick={() => openPositionEdit(activePosition)}
                      className="h-8 gap-1 rounded-lg border border-border px-2 text-xs"
                    >
                      <Pencil className="size-3.5" />
                      ویرایش واحد
                    </Button>
                    <Button
                      type="button"
                      onClick={() => openPositionReplace(activePosition)}
                      className="h-8 rounded-lg border border-border px-2 text-xs"
                    >
                      تغییر پست
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-text-secondary">
                پست فعالی ثبت نشده است.
              </p>
            )}
            {positionHistory.length > 0 ? (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-text-secondary">
                  تاریخچه پست
                </div>
                <ul className="space-y-2">
                  {positionHistory.map((row) => (
                    <li
                      key={row.id}
                      className="rounded-xl border border-border px-3 py-2"
                    >
                      <div className="font-medium text-text-primary">
                        {row.position?.title ?? row.positionId}
                      </div>
                      <div className="text-xs text-text-secondary">
                        واحد: {workUnitLabel(row)} —{" "}
                        {formatPersianDate(row.startDate)}
                        {row.endDate
                          ? ` تا ${formatPersianDate(row.endDate)}`
                          : ""}{" "}
                        — {positionAssignmentStatusLabel(row.status)}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-bold text-text-primary">انتساب شغل</h2>
        <p className="text-xs leading-5 text-text-secondary">
          هر کارمند فقط یک شغل فعال دارد؛ تغییر شغل، رکورد قبلی را با تاریخ
          مؤثر خاتمه می‌دهد.
        </p>
        {!activeJob ? (
          <Button
            type="button"
            onClick={openJobCreate}
            className="h-9 gap-1 rounded-xl bg-primary px-3 text-xs text-white"
          >
            <Plus className="size-4" />
            تعیین شغل
          </Button>
        ) : null}
        {jobListQuery.isLoading ? (
          <LoaderCircle className="size-5 animate-spin" />
        ) : (
          <div className="space-y-3 text-sm">
            {activeJob ? (
              <div className="rounded-xl border border-primary/30 bg-primary/5 px-3 py-2">
                <div className="mb-1 text-xs font-semibold text-primary">
                  شغل فعال
                </div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-medium">
                      {activeJob.job?.title ?? activeJob.jobId}
                    </div>
                    <div className="text-xs text-text-secondary">
                      از {formatPersianDate(activeJob.startDate)} — وضعیت:{" "}
                      {jobAssignmentStatusLabel(activeJob.status)}
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => openJobReplace(activeJob)}
                    className="h-8 rounded-lg border border-border px-2 text-xs"
                  >
                    تغییر شغل
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-text-secondary">
                شغل فعالی ثبت نشده است.
              </p>
            )}
            {jobHistory.length > 0 ? (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-text-secondary">
                  تاریخچه شغل
                </div>
                <ul className="space-y-2">
                  {jobHistory.map((row) => (
                    <li
                      key={row.id}
                      className="rounded-xl border border-border px-3 py-2"
                    >
                      <div className="font-medium">
                        {row.job?.title ?? row.jobId}
                      </div>
                      <div className="text-xs text-text-secondary">
                        {formatPersianDate(row.startDate)}
                        {row.endDate
                          ? ` تا ${formatPersianDate(row.endDate)}`
                          : ""}{" "}
                        — {jobAssignmentStatusLabel(row.status)}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <Modal
        isOpen={positionModal !== null}
        title={
          positionModal?.mode === "edit"
            ? "ویرایش واحد سازمانی"
            : positionModal?.mode === "replace"
              ? "تغییر پست سازمانی"
              : "انتساب پست"
        }
        onClose={() =>
          !savePositionMutation.isPending && setPositionModal(null)
        }
        footer={
          <>
            <Button
              type="button"
              onClick={() => setPositionModal(null)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={
                savePositionMutation.isPending ||
                (positionModal?.mode !== "edit" && !positionId)
              }
              onClick={() => void savePositionMutation.mutate()}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              ذخیره
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {positionModal?.mode !== "edit" ? (
            <label className="block text-sm font-medium">
              پست
              <Select
                value={positionId}
                onChange={(e) => setPositionId(e.target.value)}
                className={selectClass}
              >
                <option value="">انتخاب…</option>
                {positions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </Select>
            </label>
          ) : null}
          <label className="block text-sm font-medium">
            واحد سازمانی
            <Select
              value={workDepartmentId}
              onChange={(e) => setWorkDepartmentId(e.target.value)}
              className={selectClass}
            >
              <option value="">انتخاب…</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-sm font-medium">
            تاریخ شروع
            <PersianDatePicker
              required
              value={startDate}
              onChange={setStartDate}
              className={`${selectClass} mt-2`}
            />
          </label>
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </Modal>

      <Modal
        isOpen={jobModal !== null}
        title={jobModal?.mode === "replace" ? "تغییر شغل" : "انتساب شغل"}
        onClose={() => !saveJobMutation.isPending && setJobModal(null)}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setJobModal(null)}
              className="h-10 rounded-xl border border-border px-4 text-sm"
            >
              انصراف
            </Button>
            <Button
              type="button"
              disabled={!jobId || saveJobMutation.isPending}
              onClick={() => void saveJobMutation.mutate()}
              className="h-10 rounded-xl bg-primary px-4 text-sm text-white"
            >
              ذخیره
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <label className="block text-sm font-medium">
            {jobModal?.mode === "replace" ? "شغل مقصد" : "شغل"}
            <Select
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
              className={selectClass}
            >
              <option value="">انتخاب…</option>
              {jobSelectOptions.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-sm font-medium">
            {jobModal?.mode === "replace" ? "تاریخ مؤثر تغییر" : "تاریخ شروع"}
            <PersianDatePicker
              required
              value={jobStartDate}
              onChange={setJobStartDate}
              className={`${selectClass} mt-2`}
            />
          </label>
          {error ? <p className="text-sm text-danger">{error}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
