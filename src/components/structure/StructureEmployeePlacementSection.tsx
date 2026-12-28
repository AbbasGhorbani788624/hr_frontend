import { Select } from "../ui/Select";
import { useEffect, useMemo, useState } from "react";
import { fetchDraftContent } from "../../lib/orgStructureVersionDraftApi";
import { createDraftPlacementAdapter } from "../../lib/structure-adapters/draftPlacementAdapter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { LoaderCircle } from "lucide-react";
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
import { SearchableCompanyCatalogSelect } from "../filters/SearchableCompanyCatalogSelect";
import { SearchableDepartmentParentSelect } from "../organization/SearchableDepartmentParentSelect";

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
  endDate?: string | null;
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
  draftVersionId,
  onDraftMutated,
}: {
  companyId: string;
  draftVersionId?: string;
  onDraftMutated?: () => Promise<void>;
}) {
  const queryClient = useQueryClient();

  const draftContentQuery = useQuery({
    queryKey: ["company", companyId, "org-structure-draft-content", draftVersionId],
    enabled: Boolean(companyId && draftVersionId),
    queryFn: () => fetchDraftContent(companyId, draftVersionId!),
  });

  const placementAdapter = useMemo(() => {
    if (!draftVersionId || !draftContentQuery.data) {
      return null;
    }
    return createDraftPlacementAdapter(
      companyId,
      draftVersionId,
      draftContentQuery.data,
      queryClient,
    );
  }, [companyId, draftVersionId, draftContentQuery.data, queryClient]);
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
    enabled: Boolean(companyId) && (!draftVersionId || Boolean(placementAdapter)),
    queryFn: async () => {
      if (placementAdapter) {
        const result = await placementAdapter.listEmployeeRows({
          page,
          limit: pageSize,
          search: search || undefined,
        });
        let rows = result.rows;
        if (filterPositionId) {
          rows = rows.filter((row) => row.activePositionId === filterPositionId);
        }
        if (filterJobId) {
          rows = rows.filter((row) => row.activeJobId === filterJobId);
        }
        const data: EmployeeRow[] = rows.map((row) => {
          const nameParts = row.displayName.trim().split(/\s+/);
          return {
            id: row.employeeId,
            employeeCode: row.employeeCode,
            employmentStatus: "ACTIVE",
            person: {
              firstName: nameParts[0] ?? row.displayName,
              lastName: nameParts.slice(1).join(" "),
            },
            user: null,
            orgContext: {
              workDepartmentName: null,
              positionTitle: row.activePositionTitle,
              jobTitle: row.activeJobTitle,
              positionAssignmentTiming: row.positionStatus ?? "—",
              jobAssignmentTiming: row.jobStatus ?? "—",
            },
          };
        });
        return {
          success: true as const,
          data,
          pagination: {
            page,
            total: result.total,
            totalPages: result.totalPages,
          },
        };
      }
      return (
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
      ).data;
    },
  });

  const catalogsQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "structure-placement",
      "catalogs",
      draftVersionId ?? "live",
    ],
    queryFn: async () => {
      if (placementAdapter) {
        return placementAdapter.getCatalogs();
      }
      return {
        jobs: await fetchAllActiveJobs(),
        positions: await fetchAllActivePositions(),
        departments: await fetchAllActiveDepartments(companyId),
      };
    },
    enabled: Boolean(companyId) && (!draftVersionId || Boolean(placementAdapter)),
  });

  const assignmentPrefillQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "structure-placement",
      "prefill",
      modalEmployee?.id,
    ],
    enabled: Boolean(companyId && modalEmployee) && (!draftVersionId || Boolean(placementAdapter)),
    queryFn: async () => {
      const employeeId = modalEmployee!.id;
      if (placementAdapter) {
        const snapshot = await placementAdapter.getEmployeeAssignments(employeeId);
        return {
          positionRows: snapshot.positionAssignments.map((row) => ({
            id: row.id,
            positionId: row.positionEntityId,
            workDepartmentId: row.workDepartmentEntityId,
            status: row.status,
            startDate: row.startDate,
            endDate: row.endDate,
            isPrimary: row.isPrimary,
          })),
          jobRows: snapshot.jobAssignments.map((row) => ({
            id: row.id,
            jobId: row.jobEntityId,
            status: row.status,
            startDate: row.startDate,
            endDate: row.endDate,
            isPrimary: row.isPrimary,
          })),
        };
      }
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
      if (placementAdapter) {
        await placementAdapter.applyPlacement(modalEmployee.id, {
          positionEntityId: form.positionId,
          jobEntityId: form.jobId,
          workDepartmentEntityId: form.workDepartmentId || null,
          startDate: form.startDate,
          previousPositionEndDate: form.previousPositionEndDate,
        });
        return;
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
      if (placementAdapter) {
        await placementAdapter.invalidateQueries();
        await onDraftMutated?.();
      } else {
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "structure-placement"],
        });
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "employees"],
        });
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "structure-step-completion"],
        });
      }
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
  const selectedJobLabel = useMemo(
    () =>
      jobs.find((job) => job.id === form.jobId || job.id === filterJobId)
        ?.title,
    [jobs, form.jobId, filterJobId],
  );
  const selectedPositionLabel = useMemo(
    () =>
      positions.find(
        (position) =>
          position.id === form.positionId || position.id === filterPositionId,
      )?.title,
    [positions, form.positionId, filterPositionId],
  );
  const selectedDepartmentLabel = useMemo(
    () =>
      departments.find(
        (department) =>
          department.id === form.workDepartmentId ||
          department.id === filterWorkDepartmentId,
      )?.name,
    [departments, form.workDepartmentId, filterWorkDepartmentId],
  );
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
            <div className="mt-1">
              <SearchableDepartmentParentSelect
                companyId={companyId}
                value={filterWorkDepartmentId}
                selectedLabel={selectedDepartmentLabel}
                emptyLabel="همه واحدها"
                className={filterSelectClass}
                onChange={(id) => {
                  setFilterWorkDepartmentId(id);
                  setPage(1);
                }}
              />
            </div>
          </label>
          <label className="block text-xs font-semibold text-text-secondary">
            پست
            <div className="mt-1">
              <SearchableCompanyCatalogSelect
                kind="position"
                value={filterPositionId}
                selectedLabel={selectedPositionLabel}
                emptyLabel="همه پست‌ها"
                searchPlaceholder="جستجو نام پست…"
                className={filterSelectClass}
                onChange={(id) => {
                  setFilterPositionId(id);
                  setPage(1);
                }}
              />
            </div>
          </label>
          <label className="block text-xs font-semibold text-text-secondary">
            شغل
            <div className="mt-1">
              <SearchableCompanyCatalogSelect
                kind="job"
                value={filterJobId}
                selectedLabel={selectedJobLabel}
                emptyLabel="همه مشاغل"
                searchPlaceholder="جستجو نام شغل…"
                className={filterSelectClass}
                onChange={(id) => {
                  setFilterJobId(id);
                  setPage(1);
                }}
              />
            </div>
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
              <div className="mt-2">
                <SearchableCompanyCatalogSelect
                  kind="job"
                  value={form.jobId}
                  selectedLabel={selectedJobLabel}
                  emptyLabel="انتخاب شغل…"
                  searchPlaceholder="جستجو نام شغل…"
                  className="h-11"
                  onChange={(id) =>
                    setForm((current) => ({ ...current, jobId: id }))
                  }
                />
              </div>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-text-primary">
                پست سازمانی
                <div className="mt-2">
                  <SearchableCompanyCatalogSelect
                    kind="position"
                    value={form.positionId}
                    selectedLabel={selectedPositionLabel}
                    emptyLabel="انتخاب پست…"
                    searchPlaceholder="جستجو نام پست…"
                    className="h-11"
                    onChange={(id) =>
                      setForm((current) => ({
                        ...current,
                        positionId: id,
                      }))
                    }
                  />
                </div>
              </label>
              <label className="block text-sm font-medium text-text-primary">
                واحد سازمانی
                <div className="mt-2">
                  <SearchableDepartmentParentSelect
                    companyId={companyId}
                    value={form.workDepartmentId}
                    selectedLabel={selectedDepartmentLabel}
                    emptyLabel="انتخاب واحد…"
                    className="h-11"
                    onChange={(id) =>
                      setForm((current) => ({
                        ...current,
                        workDepartmentId: id,
                      }))
                    }
                  />
                </div>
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