import { useState, type FormEvent } from "react";
import {
  KeyRound,
  LoaderCircle,
  Plus,
  ShieldCheck,
  UserRound,
  UserRoundPen,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { toast } from "sonner";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { EmployeeOrgHealthChip } from "../components/employees/EmployeeOrgHealthChip";
import { api, getApiErrorMessage } from "../lib/api";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import { Button } from "../components/ui/Button";
import { PaginationControls } from "../components/ui/PaginationControls";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { useDebouncedSearch } from "../hooks/useDebouncedSearch";
import {
  PeopleListFilterBar,
  type EmploymentStatusFilter,
} from "../components/people/PeopleListFilterBar";
import {
  assignmentTimingLabel,
  directManagerReasonLabel,
} from "../components/organization/orgStructureLabels";

type EmployeeOrgContext = {
  workDepartmentName: string | null;
  positionTitle: string | null;
  jobTitle: string | null;
  directManagerName: string | null;
  directManagerReason?: string | null;
  positionAssignmentTiming: string;
  jobAssignmentTiming: string;
};

type CompanyEmployee = {
  id: string;
  employeeCode: string | null;
  employmentStatus: "ACTIVE" | "ON_LEAVE" | "TERMINATED";
  createdAt: string;
  person: {
    firstName: string;
    lastName: string;
    phone: string | null;
  };
  user: {
    id: string;
    username: string;
    email: string;
    isActive: boolean;
    lastLoginAt: string | null;
  } | null;
  orgContext?: EmployeeOrgContext | null;
};

type EmployeesResponse = {
  success: true;
  message: string;
  data: CompanyEmployee[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

type CredentialMode = "username" | "password";
type CredentialTarget = {
  employee: CompanyEmployee;
  mode: CredentialMode;
};

const pageSize = 10;

const statusLabels: Record<CompanyEmployee["employmentStatus"], string> = {
  ACTIVE: "فعال",
  ON_LEAVE: "در مرخصی",
  TERMINATED: "خاتمه همکاری",
};

function peopleEmployeePath(employeeId: string) {
  return `/people/${encodeURIComponent(employeeId)}`;
}

export function UsersPage() {
  const queryClient = useQueryClient();
  const { companyId, companyName } = useCompany();
  const [page, setPage] = useState(1);
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: search,
    clear: clearSearch,
  } = useDebouncedSearch({
    onQueryChange: () => setPage(1),
  });
  const [credentialTarget, setCredentialTarget] =
    useState<CredentialTarget | null>(null);
  const [credentialValue, setCredentialValue] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [operationError, setOperationError] = useState("");
  const [employmentStatus, setEmploymentStatus] =
    useState<EmploymentStatusFilter>("");
  const [filterDepartmentId, setFilterDepartmentId] = useState("");
  const [filterDepartmentLabel, setFilterDepartmentLabel] = useState("");
  const [filterPositionId, setFilterPositionId] = useState("");
  const [filterPositionLabel, setFilterPositionLabel] = useState("");
  const [filterJobId, setFilterJobId] = useState("");
  const [filterJobLabel, setFilterJobLabel] = useState("");

  const employeesQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "employees",
      page,
      search,
      employmentStatus,
      filterDepartmentId,
      filterPositionId,
      filterJobId,
    ],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<EmployeesResponse>(
          `/companies/${encodeURIComponent(companyId)}/employees`,
          {
            params: {
              page,
              limit: pageSize,
              search: search || undefined,
              includeOrgContext: true,
              ...(employmentStatus
                ? { employmentStatus }
                : {}),
              workDepartmentId: filterDepartmentId || undefined,
              positionId: filterPositionId || undefined,
              jobId: filterJobId || undefined,
            },
          },
        )
      ).data,
  });

  const clearAllFilters = () => {
    clearSearch();
    setEmploymentStatus("");
    setFilterDepartmentId("");
    setFilterDepartmentLabel("");
    setFilterPositionId("");
    setFilterPositionLabel("");
    setFilterJobId("");
    setFilterJobLabel("");
    setPage(1);
  };

  const hasListFilters =
    Boolean(search.trim()) ||
    Boolean(employmentStatus) ||
    Boolean(filterDepartmentId) ||
    Boolean(filterPositionId) ||
    Boolean(filterJobId);

  const openCredentials = (employee: CompanyEmployee, mode: CredentialMode) => {
    setCredentialTarget({ employee, mode });
    setCredentialValue(
      mode === "username" ? (employee.user?.username ?? "") : "",
    );
    setOperationError("");
  };

  const closeCredentials = () => {
    if (isSaving) return;
    setCredentialTarget(null);
    setCredentialValue("");
    setOperationError("");
  };

  const saveCredential = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!credentialTarget || !companyId) return;

    setIsSaving(true);
    setOperationError("");
    const { employee, mode } = credentialTarget;
    const route = mode === "username" ? "username" : "password";
    try {
      await api.patch(
        `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employee.id)}/${route}`,
        mode === "username"
          ? { username: credentialValue.trim() }
          : { password: credentialValue },
      );
      await queryClient.invalidateQueries({
        queryKey: ["company", companyId, "employees"],
      });
      toast.success(
        mode === "username"
          ? "نام کاربری با موفقیت تغییر کرد."
          : "گذرواژه با موفقیت تغییر کرد.",
        {
          description:
            mode === "password"
              ? "نشست‌های فعال این کاربر بسته شدند."
              : undefined,
        },
      );
      setCredentialTarget(null);
      setCredentialValue("");
    } catch (error) {
      setOperationError(
        getApiErrorMessage(
          error,
          mode === "username"
            ? "تغییر نام کاربری انجام نشد."
            : "تغییر گذرواژه انجام نشد.",
        ),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const pagination = employeesQuery.data?.pagination;
  const totalPages = Math.max(pagination?.totalPages ?? 1, 1);
  const selectedName = credentialTarget
    ? `${credentialTarget.employee.person.firstName} ${credentialTarget.employee.person.lastName}`
    : "";

  return (
    <CompanyAdminPage
      title="کارکنان"
      subtitle="فهرست کارکنان، انتساب پست و شغل، و مشاهدهٔ پروفایل سازمانی."
      guide=""
      headerActions={
        companyId ? (
          <Link
            to={`/people/new?companyId=${encodeURIComponent(companyId)}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <Plus className="size-4" aria-hidden="true" />
            افزودن کارمند
          </Link>
        ) : null
      }
    >
      <PeopleListFilterBar
        companyName={companyName}
        searchDraft={searchDraft}
        onSearchDraftChange={setSearchDraft}
        employmentStatus={employmentStatus}
        onEmploymentStatusChange={(value) => {
          setEmploymentStatus(value);
          setPage(1);
        }}
        workDepartmentId={filterDepartmentId}
        onWorkDepartmentIdChange={(id) => {
          setFilterDepartmentId(id);
          setPage(1);
        }}
        workDepartmentLabel={filterDepartmentLabel}
        onWorkDepartmentLabelChange={setFilterDepartmentLabel}
        positionId={filterPositionId}
        onPositionIdChange={(id) => {
          setFilterPositionId(id);
          setPage(1);
        }}
        positionLabel={filterPositionLabel}
        onPositionLabelChange={setFilterPositionLabel}
        jobId={filterJobId}
        onJobIdChange={(id) => {
          setFilterJobId(id);
          setPage(1);
        }}
        jobLabel={filterJobLabel}
        onJobLabelChange={setFilterJobLabel}
        onClearAll={clearAllFilters}
        listCount={employeesQuery.data?.data.length}
        totalCount={pagination?.total}
        isRefreshing={employeesQuery.isFetching && !employeesQuery.isLoading}
      />

      {operationError && (
        <p
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {operationError}
        </p>
      )}

      {employeesQuery.isLoading ? (
        <div
          className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-10 text-sm text-text-secondary"
          role="status"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال دریافت کارکنان...
        </div>
      ) : employeesQuery.isError ? (
        <p
          className="rounded-2xl border border-danger/30 bg-danger/10 p-5 text-sm text-danger"
          role="alert"
        >
          {getApiErrorMessage(
            employeesQuery.error,
            "دریافت فهرست کارکنان انجام نشد.",
          )}
        </p>
      ) : (employeesQuery.data?.data.length ?? 0) === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <UserRound
            className="mx-auto size-8 text-text-secondary"
            aria-hidden="true"
          />
          <p className="mt-3 font-semibold text-text-primary">
            {hasListFilters
              ? "کارمندی با این جستجو و فیلترها پیدا نشد"
              : "هنوز کارمندی ثبت نشده است"}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            {hasListFilters
              ? "عبارت جستجو را تغییر دهید یا فیلترها را پاک کنید."
              : "برای شروع، کارمند جدید اضافه کنید."}
          </p>
          {hasListFilters ? (
            <Button
              type="button"
              onClick={clearAllFilters}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl border border-border bg-background px-4 text-sm font-semibold"
            >
              پاک کردن فیلترها
            </Button>
          ) : companyId ? (
            <Link
              to={`/people/new?companyId=${encodeURIComponent(companyId)}`}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              افزودن کارمند
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <ul className="max-h-[70vh] space-y-3 overflow-y-auto overscroll-contain pe-1">
            {employeesQuery.data?.data.map((employee) => (
              <li
                key={employee.id}
                className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
                      <UserRound className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-text-primary">
                          <Link
                            to={peopleEmployeePath(employee.id)}
                            className="hover:text-primary hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                          >
                            {employee.person.firstName}{" "}
                            {employee.person.lastName}
                          </Link>
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            employee.employmentStatus === "ACTIVE"
                              ? "bg-success/10 text-success"
                              : "bg-background text-text-secondary"
                          }`}
                        >
                          {statusLabels[employee.employmentStatus]}
                        </span>
                        <EmployeeOrgHealthChip orgContext={employee.orgContext} />
                      </div>
                      <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 xl:grid-cols-3">
                        <div>
                          <dt className="text-xs text-text-secondary">
                            نام کاربری
                          </dt>
                          <dd className="mt-0.5 font-medium text-text-primary">
                            <bdi>{employee.user?.username ?? "—"}</bdi>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-text-secondary">ایمیل</dt>
                          <dd className="mt-0.5 break-all font-medium text-text-primary">
                            <bdi>{employee.user?.email ?? "—"}</bdi>
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-text-secondary">کد پرسنلی</dt>
                          <dd className="mt-0.5 font-medium text-text-primary">
                            {employee.employeeCode ? (
                              <bdi dir="ltr" className="font-mono text-sm">
                                {employee.employeeCode}
                              </bdi>
                            ) : (
                              <span className="text-text-secondary">ثبت نشده</span>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-text-secondary">تلفن</dt>
                          <dd className="mt-0.5 font-medium text-text-primary">
                            {employee.person.phone
                              ? toFarsiNumber(employee.person.phone)
                              : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-text-secondary">
                            واحد سازمانی
                          </dt>
                          <dd className="mt-0.5 font-medium text-text-primary">
                            {employee.orgContext?.workDepartmentName ?? (
                              <span className="text-text-secondary">
                                {employee.orgContext
                                  ?.positionAssignmentTiming === "ACTIVE"
                                  ? "واحد سازمانی مشخص نشده (پیش‌فرض واحد پست)"
                                  : (assignmentTimingLabel[
                                      employee.orgContext
                                        ?.positionAssignmentTiming ?? "NONE"
                                    ] ?? "بدون انتساب پست")}
                              </span>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-text-secondary">پست</dt>
                          <dd className="mt-0.5 font-medium text-text-primary">
                            {employee.orgContext?.positionTitle ?? (
                              <span className="text-text-secondary">
                                {assignmentTimingLabel[
                                  employee.orgContext
                                    ?.positionAssignmentTiming ?? "NONE"
                                ] ?? "بدون انتساب پست"}
                              </span>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-text-secondary">شغل</dt>
                          <dd className="mt-0.5 font-medium text-text-primary">
                            {employee.orgContext?.jobTitle ?? (
                              <span className="text-text-secondary">
                                {assignmentTimingLabel[
                                  employee.orgContext?.jobAssignmentTiming ??
                                    "NONE"
                                ] ?? "بدون انتساب شغل"}
                              </span>
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-text-secondary">
                            مدیر مستقیم
                          </dt>
                          <dd className="mt-0.5 font-medium text-text-primary">
                            {employee.orgContext?.directManagerName ?? (
                              <span className="text-text-secondary">
                                {employee.orgContext?.directManagerReason
                                  ? (directManagerReasonLabel[
                                      employee.orgContext.directManagerReason
                                    ] ??
                                    employee.orgContext.directManagerReason)
                                  : "بدون انتساب پست فعال"}
                              </span>
                            )}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link
                      to={peopleEmployeePath(employee.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary-light/20 px-3 text-xs font-semibold text-primary hover:bg-primary-light/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      پروفایل و انتساب
                    </Link>
                    <Button
                      type="button"
                      disabled={!employee.user}
                      onClick={() => openCredentials(employee, "username")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-text-primary hover:border-primary hover:text-primary disabled:opacity-50"
                    >
                      <UserRoundPen className="size-4" aria-hidden="true" />
                      نام کاربری
                    </Button>
                    <Button
                      type="button"
                      disabled={!employee.user}
                      onClick={() => openCredentials(employee, "password")}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-text-primary hover:border-primary hover:text-primary disabled:opacity-50"
                    >
                      <KeyRound className="size-4" aria-hidden="true" />
                      گذرواژه
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
            <p className="text-sm text-text-secondary" role="status">
              صفحه {toFarsiNumber(pagination?.page ?? page)} از{" "}
              {toFarsiNumber(totalPages)}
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
        isOpen={credentialTarget !== null}
        title={
          credentialTarget?.mode === "username"
            ? "تغییر نام کاربری"
            : "تغییر گذرواژه"
        }
        description={`اطلاعات ورود ${selectedName} را به‌روزرسانی کنید.`}
        onClose={closeCredentials}
        closeDisabled={isSaving}
        footer={
          <>
            <Button
              type="button"
              disabled={isSaving}
              onClick={closeCredentials}
              className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
            >
              انصراف
            </Button>
            <Button
              type="submit"
              form="user-credential-form"
              disabled={isSaving || credentialValue.length === 0}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
            >
              {isSaving && (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              {isSaving ? "در حال ذخیره..." : "ذخیره تغییر"}
            </Button>
          </>
        }
      >
        <form
          id="user-credential-form"
          className="space-y-4"
          onSubmit={(event) => void saveCredential(event)}
        >
          <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary-light/30 p-3 text-sm leading-6 text-text-secondary">
            <ShieldCheck
              className="mt-0.5 size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p>
              {credentialTarget?.mode === "password"
                ? "گذرواژهٔ جدید حداقل ۵ نویسه باشد. پس از تغییر، همهٔ نشست‌های فعال کاربر بسته می‌شوند."
                : "نام کاربری باید ۳ تا ۱۰۰ نویسه و شامل حروف انگلیسی، عدد، نقطه، خط تیره یا زیرخط باشد."}
            </p>
          </div>
          <label
            htmlFor="credential-value"
            className="block text-sm font-medium text-text-primary"
          >
            {credentialTarget?.mode === "username"
              ? "نام کاربری جدید"
              : "گذرواژهٔ جدید"}
            <Input
              id="credential-value"
              type={credentialTarget?.mode === "password" ? "password" : "text"}
              autoComplete="off"
              minLength={credentialTarget?.mode === "password" ? 5 : 3}
              maxLength={credentialTarget?.mode === "password" ? 72 : 100}
              pattern={
                credentialTarget?.mode === "username"
                  ? "[A-Za-z0-9._-]{3,100}"
                  : undefined
              }
              required
              value={credentialValue}
              onChange={(event) =>
                setCredentialValue(event.currentTarget.value)
              }
              className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
              dir={credentialTarget?.mode === "username" ? "ltr" : undefined}
            />
          </label>
          {operationError && (
            <p className="text-sm leading-6 text-danger" role="alert">
              {operationError}
            </p>
          )}
        </form>
      </Modal>
    </CompanyAdminPage>
  );
}
