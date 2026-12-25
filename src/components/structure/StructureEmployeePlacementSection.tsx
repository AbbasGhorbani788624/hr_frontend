import { Select } from "../ui/Select";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { LoaderCircle, MapPin } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { EmployeeOrgHealthChip } from "../employees/EmployeeOrgHealthChip";
import { PaginationControls } from "../ui/PaginationControls";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../ui/tableStyles";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { formatPersianDate } from "../profile/profileTableUtils";
import {
  fetchAllActiveDepartments,
  fetchAllActiveJobs,
  fetchAllActivePositions,
} from "../../lib/orgCatalogFetch";
import {
  DebouncedSearchField,
  useDebouncedSearch,
} from "../../hooks/useDebouncedSearch";

type EmployeeRow = {
  id: string;
  employeeCode: string | null;
  employmentStatus: string;
  person: { firstName: string; lastName: string };
  user: { username: string } | null;
  orgContext?: {
    workDepartmentName: string | null;
    positionTitle: string | null;
    jobTitle: string | null;
    positionAssignmentTiming: string;
    jobAssignmentTiming: string;
  } | null;
};

type PositionAssignment = {
  id: string;
  positionId: string;
  workDepartmentId: string | null;
  status: string;
  startDate: string;
  endDate?: string | null;
  isPrimary: boolean;
};

type JobAssignment = {
  id: string;
  jobId: string;
  status: string;
  startDate: string;
  isPrimary: boolean;
};

type PlacementForm = {
  jobId: string;
  positionId: string;
  workDepartmentId: string;
  startDate: string;
  /** When changing post, end date for the previous primary assignment */
  previousPositionEndDate: string;
};

const selectClass =
  "mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

const filterSelectClass =
  "h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

type EmploymentStatusFilter = "" | "ACTIVE" | "ON_LEAVE" | "TERMINATED";

const pageSize = 10;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function personName(row: EmployeeRow) {
  return `${row.person.firstName} ${row.person.lastName}`.trim();
}

async function saveEmployeePlacement(
  companyId: string,
  employeeId: string,
  form: PlacementForm,
  positionRows: PositionAssignment[],
  jobRows: JobAssignment[],
) {
  const { positionId, workDepartmentId, startDate, jobId, previousPositionEndDate } =
    form;
  const activePosition = positionRows.find(
    (row) => row.status === "ACTIVE" && row.isPrimary,
  );
  const activeJob = jobRows.find(
    (row) => row.status === "ACTIVE" && row.isPrimary,
  );

  if (!activePosition) {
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
  } else if (activePosition.positionId !== positionId) {
    await api.post(
      `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/position-assignments/${encodeURIComponent(activePosition.id)}/end`,
      { endDate: previousPositionEndDate || startDate },
    );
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
  } else {
    await api.patch(
      `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/position-assignments/${encodeURIComponent(activePosition.id)}`,
      {
        workDepartmentId: workDepartmentId || null,
        startDate,
      },
    );
  }

  if (!activeJob) {
    await api.post(
      `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/job-assignments`,
      { jobId, startDate, isPrimary: true, status: "ACTIVE" },
    );
  } else if (activeJob.jobId !== jobId) {
    await api.post(
      `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/job-assignments/${encodeURIComponent(activeJob.id)}/change`,
      {
        newJobId: jobId,
        effectiveDate: startDate,
        isPrimary: activeJob.isPrimary,
      },
    );
  }
}

export function StructureEmployeePlacementSection({
  companyId,
}: {
  companyId: string;
}) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: search,
  } = useDebouncedSearch({ onQueryChange: () => setPage(1) });
  const [employmentStatusFilter, setEmploymentStatusFilter] =
    useState<EmploymentStatusFilter>("");
  const [filterWorkDepartmentId, setFilterWorkDepartmentId] = useState("");
  const [filterPositionId, setFilterPositionId] = useState("");
  const [filterJobId, setFilterJobId] = useState("");

  const [modalEmployee, setModalEmployee] = useState<EmployeeRow | null>(null);
  const [form, setForm] = useState<PlacementForm>({
    jobId: "",
    positionId: "",
    workDepartmentId: "",
    startDate: todayIso(),
    previousPositionEndDate: todayIso(),
  });
  const [modalError, setModalError] = useState("");

  const employeesQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "structure-placement",
      "employees",
      page,
      search,
      employmentStatusFilter,
      filterWorkDepartmentId,
      filterPositionId,
      filterJobId,
    ],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: EmployeeRow[];
          pagination: {
            page: number;
            total: number;
            totalPages: number;
          };
        }>(`/companies/${encodeURIComponent(companyId)}/employees`, {
          params: {
            page,
            limit: pageSize,
            search: search || undefined,
            includeOrgContext: true,
            ...(employmentStatusFilter
              ? { employmentStatus: employmentStatusFilter }
              : {}),
            ...(filterWorkDepartmentId
              ? { workDepartmentId: filterWorkDepartmentId }
              : {}),
            ...(filterPositionId ? { positionId: filterPositionId } : {}),
            ...(filterJobId ? { jobId: filterJobId } : {}),
          },
        })
      ).data,
  });

  const catalogsQuery = useQuery({
    queryKey: ["company", companyId, "structure-placement", "catalogs"],
    queryFn: async () => ({
      jobs: await fetchAllActiveJobs(),
      positions: await fetchAllActivePositions(),
      departments: await fetchAllActiveDepartments(companyId),
    }),
    enabled: Boolean(companyId),
  });

  const assignmentPrefillQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "structure-placement",
      "prefill",
      modalEmployee?.id,
    ],
    enabled: Boolean(companyId && modalEmployee),
    queryFn: async () => {
      const employeeId = modalEmployee!.id;
      const [positions, jobs] = await Promise.all([
        api.get<{ success: true; data: PositionAssignment[] }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/position-assignments`,
        ),
        api.get<{ success: true; data: JobAssignment[] }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/job-assignments`,
        ),
      ]);
      return {
        positionRows: positions.data.data,
        jobRows: jobs.data.data,
      };
    },
  });

  const openModal = (employee: EmployeeRow) => {
    setModalError("");
    setModalEmployee(employee);
    const start = todayIso();
    setForm({
      jobId: "",
      positionId: "",
      workDepartmentId: "",
      startDate: start,
      previousPositionEndDate: start,
    });
  };

  const closeModal = () => {
    if (saveMutation.isPending) return;
    setModalEmployee(null);
    setModalError("");
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!modalEmployee) return;
      if (!form.jobId || !form.positionId) {
        throw new Error("شغل و پست سازمانی را انتخاب کنید.");
      }
      const prefill = assignmentPrefillQuery.data;
      if (!prefill) {
        throw new Error("در حال بارگذاری انتساب‌های فعلی…");
      }
      await saveEmployeePlacement(
        companyId,
        modalEmployee.id,
        form,
        prefill.positionRows,
        prefill.jobRows,
      );
    },
    onSuccess: async () => {
      toast.success("جایگاه سازمانی ذخیره شد.");
      setModalEmployee(null);
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "structure-placement"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "employees"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "structure-step-completion"],
      });
    },
    onError: (err) => {
      const message =
        err instanceof Error
          ? err.message
          : getApiErrorMessage(err, "ذخیره جایگاه ناموفق بود.");
      setModalError(message);
    },
  });

  useEffect(() => {
    if (
      !modalEmployee ||
      assignmentPrefillQuery.isLoading ||
      !assignmentPrefillQuery.data
    ) {
      return;
    }
    const activePosition = assignmentPrefillQuery.data.positionRows.find(
      (row) => row.status === "ACTIVE" && row.isPrimary,
    );
    const activeJob = assignmentPrefillQuery.data.jobRows.find(
      (row) => row.status === "ACTIVE" && row.isPrimary,
    );
    const start =
      activePosition?.startDate ?? activeJob?.startDate ?? todayIso();
    setForm({
      positionId: activePosition?.positionId ?? "",
      workDepartmentId: activePosition?.workDepartmentId ?? "",
      jobId: activeJob?.jobId ?? "",
      startDate: start,
      previousPositionEndDate: start,
    });
  }, [
    modalEmployee,
    assignmentPrefillQuery.data,
    assignmentPrefillQuery.isLoading,
  ]);

  const jobs = catalogsQuery.data?.jobs ?? [];
  const positions = catalogsQuery.data?.positions ?? [];
  const departments = catalogsQuery.data?.departments ?? [];
  const pagination = employeesQuery.data?.pagination;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);

  const hasListFilters =
    Boolean(search.trim()) ||
    Boolean(employmentStatusFilter) ||
    Boolean(filterWorkDepartmentId) ||
    Boolean(filterPositionId) ||
    Boolean(filterJobId);

  const clearListFilters = () => {
    setSearchDraft("");
    setEmploymentStatusFilter("");
    setFilterWorkDepartmentId("");
    setFilterPositionId("");
    setFilterJobId("");
    setPage(1);
  };

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-bold text-text-primary">
          انتساب پست و شغل به کارکنان
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          پس از تعریف واحد، شغل و پست، برای هر کارمند موجود پست، شغل و واحد سازمانی را
          مشخص کنید. رابطه پست–شغل با همین انتساب شکل می‌گیرد. برای ثبت کارمند جدید به{" "}
          <Link to={`/people/new?companyId=${encodeURIComponent(companyId)}`} className="font-semibold text-primary hover:underline">
            افزودن کارمند
          </Link>{" "}
          بروید؛ مدیریت کامل در{" "}
          <Link to="/people" className="font-semibold text-primary hover:underline">
            کارکنان
          </Link>
          .
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
        <DebouncedSearchField
          value={searchDraft}
          onChange={setSearchDraft}
          placeholder="جستجو نام، کد پرسنلی، نام کاربری یا ایمیل…"
          wrapperClassName="w-full sm:max-w-md"
          aria-label="جستجو در کارکنان"
        />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-xs font-semibold text-text-secondary">
            وضعیت استخدام
            <Select
              value={employmentStatusFilter}
              onChange={(event) => {
                setEmploymentStatusFilter(
                  event.target.value as EmploymentStatusFilter,
                );
                setPage(1);
              }}
              className={`${filterSelectClass} mt-1`}
              aria-label="فیلتر وضعیت استخدام"
            >
              <option value="">همه</option>
              <option value="ACTIVE">فعال</option>
              <option value="ON_LEAVE">در مرخصی</option>
              <option value="TERMINATED">خاتمه همکاری</option>
            </Select>
          </label>
          <label className="block text-xs font-semibold text-text-secondary">
            واحد کاری
            <Select
              value={filterWorkDepartmentId}
              onChange={(event) => {
                setFilterWorkDepartmentId(event.target.value);
                setPage(1);
              }}
              className={`${filterSelectClass} mt-1`}
              aria-label="فیلتر واحد کاری"
            >
              <option value="">همه واحدها</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-xs font-semibold text-text-secondary">
            پست
            <Select
              value={filterPositionId}
              onChange={(event) => {
                setFilterPositionId(event.target.value);
                setPage(1);
              }}
              className={`${filterSelectClass} mt-1`}
              aria-label="فیلتر پست"
            >
              <option value="">همه پست‌ها</option>
              {positions.map((position) => (
                <option key={position.id} value={position.id}>
                  {position.title}
                </option>
              ))}
            </Select>
          </label>
          <label className="block text-xs font-semibold text-text-secondary">
            شغل
            <Select
              value={filterJobId}
              onChange={(event) => {
                setFilterJobId(event.target.value);
                setPage(1);
              }}
              className={`${filterSelectClass} mt-1`}
              aria-label="فیلتر شغل"
            >
              <option value="">همه مشاغل</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </Select>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
          {pagination ? (
            <span>
              {toFarsiNumber(String(pagination.total))} کارمند
            </span>
          ) : null}
          {hasListFilters ? (
            <Button
              type="button"
              onClick={clearListFilters}
              className="h-8 rounded-lg border border-border bg-background px-3 text-xs font-semibold text-text-secondary"
            >
              پاک کردن فیلترها
            </Button>
          ) : null}
        </div>
      </div>

      {employeesQuery.isLoading ? (
        <div
          className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-10 text-sm text-text-secondary"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال بارگذاری فهرست کارکنان…
        </div>
      ) : employeesQuery.isError ? (
        <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
          {getApiErrorMessage(employeesQuery.error, "بارگذاری کارکنان ناموفق بود.")}
        </p>
      ) : (employeesQuery.data?.data.length ?? 0) === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <p className="text-sm font-semibold text-text-primary">
            {hasListFilters
              ? "کارمندی با این جستجو و فیلترها پیدا نشد."
              : "هنوز کارمندی ثبت نشده است."}
          </p>
          <p className="mt-2 text-xs leading-5 text-text-secondary">
            {hasListFilters
              ? "عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
              : "برای شروع از افزودن کارمند استفاده کنید."}
          </p>
          {hasListFilters ? (
            <Button
              type="button"
              onClick={clearListFilters}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-semibold"
            >
              پاک کردن فیلترها
            </Button>
          ) : null}
          {!hasListFilters ? (
            <Link
              to={`/people/new?companyId=${encodeURIComponent(companyId)}`}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
            >
              افزودن کارمند
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="data-table-viewport rounded-2xl border border-border bg-surface">
            <table className={`min-w-[48rem] ${dataTableClassName}`}>
              <thead className="border-b border-border bg-background text-xs text-text-secondary">
                <tr>
                  <th className={dataTableHeadCellClassName}>کد پرسنلی</th>
                  <th className={dataTableHeadCellClassName}>نام کارمند</th>
                  <th className={dataTableHeadCellClassName}>واحد</th>
                  <th className={dataTableHeadCellClassName}>پست</th>
                  <th className={dataTableHeadCellClassName}>شغل</th>
                  <th className={dataTableHeadCellClassName}>وضعیت انتساب</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {employeesQuery.data?.data.map((employee) => (
                  <tr
                    key={employee.id}
                    className="border-b border-border last:border-0"
                  >
                    <td className={dataTableBodyCellClassName}>
                      <span
                        dir="ltr"
                        className="font-mono text-xs text-text-secondary"
                      >
                        {employee.employeeCode ?? "—"}
                      </span>
                    </td>
                    <td
                      className={`${dataTableBodyCellClassName} text-right text-text-primary`}
                    >
                      <div className="font-medium">{personName(employee)}</div>
                      <div className="text-xs text-text-secondary">
                        {employee.user?.username ?? "—"}
                      </div>
                    </td>
                    <td className={`${dataTableBodyCellClassName} text-text-secondary`}>
                      {employee.orgContext?.workDepartmentName ?? "—"}
                    </td>
                    <td className={`${dataTableBodyCellClassName} text-text-secondary`}>
                      {employee.orgContext?.positionTitle ?? "—"}
                    </td>
                    <td className={`${dataTableBodyCellClassName} text-text-secondary`}>
                      {employee.orgContext?.jobTitle ?? "—"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <EmployeeOrgHealthChip orgContext={employee.orgContext} />
                    </td>
                    <td className={`${dataTableBodyCellClassName} table-actions-cell`}>
                      <Button
                        type="button"
                        onClick={() => openModal(employee)}
                        disabled={catalogsQuery.isLoading}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/40 px-3 text-xs font-semibold text-primary hover:bg-primary-light disabled:opacity-50"
                      >
                        تعیین جایگاه
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
            <p className="text-sm text-text-secondary">
              {toFarsiNumber(pagination?.total ?? 0)} کارمند — صفحه{" "}
              {toFarsiNumber(pagination?.page ?? page)} از {toFarsiNumber(totalPages)}
            </p>
            <PaginationControls
              page={pagination?.page ?? page}
              totalPages={totalPages}
              onPageChange={setPage}
              disabled={employeesQuery.isFetching}
            />
          </footer>
        </>
      )}

      <Modal
        isOpen={Boolean(modalEmployee)}
        onClose={closeModal}
        closeDisabled={saveMutation.isPending}
        title={
          modalEmployee
            ? `جایگاه سازمانی — ${personName(modalEmployee)}`
            : "جایگاه سازمانی"
        }
      >
        {assignmentPrefillQuery.isLoading ? (
          <p className="flex items-center gap-2 text-sm text-text-secondary">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            در حال بارگذاری انتساب‌های فعلی…
          </p>
        ) : (
          <div className="space-y-4">
            {modalError ? (
              <p className="rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger" role="alert">
                {modalError}
              </p>
            ) : null}
            <label className="block text-sm font-medium text-text-primary">
              شغل
              <Select
                value={form.jobId}
                onChange={(e) =>
                  setForm((current) => ({ ...current, jobId: e.target.value }))
                }
                className={selectClass}
              >
                <option value="">انتخاب شغل…</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </Select>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-text-primary">
                پست سازمانی
                <Select
                  value={form.positionId}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      positionId: e.target.value,
                    }))
                  }
                  className={selectClass}
                >
                  <option value="">انتخاب پست…</option>
                  {positions.map((position) => (
                    <option key={position.id} value={position.id}>
                      {position.title}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="block text-sm font-medium text-text-primary">
                واحد سازمانی
                <Select
                  value={form.workDepartmentId}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      workDepartmentId: e.target.value,
                    }))
                  }
                  className={selectClass}
                >
                  <option value="">انتخاب واحد…</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </Select>
                <span className="mt-1 block text-xs text-text-secondary">
                  خالی = واحد ساختاری پست
                </span>
              </label>
            </div>
            {assignmentPrefillQuery.data &&
            (assignmentPrefillQuery.data.positionRows.length > 0 ||
              assignmentPrefillQuery.data.jobRows.length > 0) ? (
              <div className="rounded-xl border border-border bg-background p-3 text-xs">
                <p className="mb-2 font-semibold text-text-primary">
                  تاریخچه انتساب‌ها
                </p>
                <ul className="space-y-1 text-text-secondary">
                  {assignmentPrefillQuery.data.positionRows.map((row) => (
                    <li key={row.id}>
                      پست — {formatPersianDate(row.startDate)}
                      {row.endDate
                        ? ` تا ${formatPersianDate(row.endDate)}`
                        : ""}{" "}
                      · {row.status}
                    </li>
                  ))}
                  {assignmentPrefillQuery.data.jobRows.map((row) => (
                    <li key={row.id}>
                      شغل — {formatPersianDate(row.startDate)}
                      {row.endDate
                        ? ` تا ${formatPersianDate(row.endDate)}`
                        : ""}{" "}
                      · {row.status}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-text-primary">
                تاریخ شروع انتساب
                <PersianDatePicker
                  required
                  value={form.startDate}
                  onChange={(value) =>
                    setForm((current) => ({ ...current, startDate: value }))
                  }
                  className={`${selectClass} mt-2`}
                />
              </label>
              {assignmentPrefillQuery.data?.positionRows.some(
                (row) => row.status === "ACTIVE" && row.isPrimary,
              ) &&
              form.positionId !==
                assignmentPrefillQuery.data.positionRows.find(
                  (row) => row.status === "ACTIVE" && row.isPrimary,
                )?.positionId ? (
                <label className="block text-sm font-medium text-text-primary">
                  تاریخ پایان در پست قبلی
                  <PersianDatePicker
                    required
                    value={form.previousPositionEndDate}
                    onChange={(value) =>
                      setForm((current) => ({
                        ...current,
                        previousPositionEndDate: value,
                      }))
                    }
                    className={`${selectClass} mt-2`}
                  />
                </label>
              ) : null}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                onClick={closeModal}
                disabled={saveMutation.isPending}
                className="rounded-xl border border-border px-4 py-2 text-sm"
              >
                انصراف
              </Button>
              <Button
                type="button"
                disabled={saveMutation.isPending || assignmentPrefillQuery.isLoading}
                onClick={() => saveMutation.mutate()}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
              >
                {saveMutation.isPending ? "در حال ذخیره…" : "ذخیره جایگاه"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}