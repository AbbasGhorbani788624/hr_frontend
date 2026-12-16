import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Building2, LoaderCircle, Users } from "lucide-react";
import { api, getApiErrorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../components/ui/tableStyles";
import { DebouncedSearchField, useDebouncedSearch } from "../hooks/useDebouncedSearch";
import { formatPersianDate } from "../utils/persianDate";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type CompanyDetails = {
  id: string;
  name: string;
  isActive: boolean;
  region: "IRAN" | "INTERNATIONAL";
  industry: string;
  subIndustry: string | null;
  country: string | null;
  province: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  userCount: number;
  primaryAdmin: {
    id: string;
    username: string;
    email: string;
    isActive: boolean;
    name: string;
  } | null;
};

type CompanyDetailsResponse = {
  success: true;
  message: string;
  data: CompanyDetails;
};

type CompanyUser = {
  employeeId: string;
  roleCode: string;
  person: { firstName: string; lastName: string };
  user: {
    id: string;
    username: string;
    email: string;
    isActive: boolean;
    lastLoginAt: string | null;
  } | null;
};

type CompanyUsersResponse = {
  success: true;
  data: CompanyUser[];
  pagination: Pagination;
};

type CompanyAuditLog = {
  id: string;
  action: string;
  createdAt: string;
  user: { id: string; username: string } | null;
};

type CompanyAuditLogsResponse = {
  success: true;
  data: CompanyAuditLog[];
  pagination: Pagination;
};

const actionLabels: Record<string, string> = {
  COMPANY_CREATED: "ایجاد شرکت",
  COMPANY_UPDATED: "ویرایش اطلاعات شرکت",
  COMPANY_DEACTIVATED: "غیرفعال‌سازی شرکت",
  COMPANY_REACTIVATED: "فعال‌سازی مجدد شرکت",
  COMPANY_ADMIN_CREATED: "ایجاد ادمین شرکت",
  COMPANY_USER_CREATED: "ایجاد کاربر شرکت",
  COMPANY_USER_UPDATED: "ویرایش کاربر شرکت",
  COMPANY_CREATE_FAILED: "شکست در ایجاد شرکت",
  COMPANY_UPDATE_FAILED: "شکست در ویرایش شرکت",
  COMPANY_DEACTIVATION_FAILED: "شکست در غیرفعال‌سازی شرکت",
  COMPANY_REACTIVATION_FAILED: "شکست در فعال‌سازی شرکت",
};

function PageControls({
  pagination,
  onPageChange,
}: {
  pagination?: Pagination;
  onPageChange: (page: number) => void;
}) {
  if (!pagination || pagination.totalPages <= 1) return null;

  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-sm text-text-secondary">
      <span>
        صفحه {toFarsiNumber(pagination.page)} از{" "}
        {toFarsiNumber(pagination.totalPages)}
      </span>
      <div className="flex gap-2">
        <Button
          type="button"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={!pagination.hasPreviousPage}
          className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
        >
          قبلی
        </Button>
        <Button
          type="button"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={!pagination.hasNextPage}
          className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
        >
          بعدی
        </Button>
      </div>
    </div>
  );
}

export function SuperAdminCompanyDetailsPage() {
  const { companyId = "" } = useParams();
  const [usersPage, setUsersPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const {
    draft: searchDraft,
    setDraft: setSearchDraft,
    query: search,
  } = useDebouncedSearch({
    onQueryChange: () => setUsersPage(1),
  });

  const companyQuery = useQuery({
    queryKey: ["super-admin", "company", companyId],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<CompanyDetailsResponse>(
          `/admin/companies/${encodeURIComponent(companyId)}`,
        )
      ).data.data,
  });

  const usersQuery = useQuery({
    queryKey: ["super-admin", "company-users", companyId, usersPage, search],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<CompanyUsersResponse>(
          `/admin/companies/${encodeURIComponent(companyId)}/users`,
          { params: { page: usersPage, limit: 10, search } },
        )
      ).data,
  });

  const auditQuery = useQuery({
    queryKey: ["super-admin", "company-audit-logs", companyId, auditPage],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<CompanyAuditLogsResponse>(
          `/admin/companies/${encodeURIComponent(companyId)}/audit-logs`,
          { params: { page: auditPage, limit: 10 } },
        )
      ).data,
  });

  if (companyQuery.isLoading) {
    return (
      <div className="flex min-h-56 items-center justify-center gap-2 text-sm text-text-secondary">
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        در حال دریافت جزئیات شرکت...
      </div>
    );
  }

  if (companyQuery.isError || !companyQuery.data) {
    return (
      <section className="space-y-4" dir="rtl">
        <Link
          to="/admin/companies"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          بازگشت به فهرست شرکت‌ها
        </Link>
        <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger" role="alert">
          {getApiErrorMessage(
            companyQuery.error,
            "دریافت جزئیات شرکت انجام نشد.",
          )}
        </p>
      </section>
    );
  }

  const company = companyQuery.data;
  const companyUsers = usersQuery.data?.data ?? [];
  const companyAuditLogs = auditQuery.data?.data ?? [];

  return (
    <section className="mx-auto max-w-7xl space-y-5 pb-8" dir="rtl">
      <Link
        to="/admin/companies"
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        بازگشت به فهرست شرکت‌ها
      </Link>

      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
              <Building2 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-primary">جزئیات شرکت</p>
              <h1 className="mt-1 text-2xl font-bold text-text-primary">
                {company.name}
              </h1>
              <p className="mt-2 text-sm text-text-secondary">
                {company.industry}
                {company.subIndustry ? ` · ${company.subIndustry}` : ""}
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              company.isActive
                ? "bg-success/10 text-success"
                : "bg-text-secondary/10 text-text-secondary"
            }`}
          >
            {company.isActive ? "فعال" : "غیرفعال"}
          </span>
        </div>
      </header>

      <section className="grid gap-4 lg:grid-cols-3">
        <article className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-bold text-text-primary">اطلاعات عمومی</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="text-text-secondary">شناسه سامانه</dt>
              <dd className="mt-1 break-all font-mono text-xs text-text-primary">
                {company.id}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">منطقه فعالیت</dt>
              <dd className="mt-1 text-text-primary">
                {company.region === "INTERNATIONAL" ? "بین‌المللی" : "ایران"}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">موقعیت</dt>
              <dd className="mt-1 text-text-primary">
                {[company.province, company.country].filter(Boolean).join("، ") ||
                  "ثبت نشده"}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">توضیحات</dt>
              <dd className="mt-1 whitespace-pre-wrap text-text-primary">
                {company.description || "ثبت نشده"}
              </dd>
            </div>
          </dl>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-bold text-text-primary">ادمین اصلی</h2>
          {company.primaryAdmin ? (
            <dl className="mt-4 grid gap-3 text-sm">
              <div>
                <dt className="text-text-secondary">نام</dt>
                <dd className="mt-1 text-text-primary">
                  {company.primaryAdmin.name ||
                    company.primaryAdmin.username}
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">نام کاربری</dt>
                <dd className="mt-1 text-text-primary">
                  <bdi>{company.primaryAdmin.username}</bdi>
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">ایمیل</dt>
                <dd className="mt-1 break-all text-text-primary">
                  <bdi>{company.primaryAdmin.email}</bdi>
                </dd>
              </div>
              <div>
                <dt className="text-text-secondary">وضعیت حساب</dt>
                <dd className="mt-1 text-text-primary">
                  {company.primaryAdmin.isActive ? "فعال" : "غیرفعال"}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-sm text-text-secondary">
              برای این شرکت ادمین اصلی ثبت نشده است.
            </p>
          )}
        </article>

        <article className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-bold text-text-primary">وضعیت ثبت</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="text-text-secondary">تعداد کاربران مرتبط</dt>
              <dd className="mt-1 flex items-center gap-2 font-semibold text-text-primary">
                <Users className="size-4 text-primary" aria-hidden="true" />
                {toFarsiNumber(String(company.userCount))}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">تاریخ ایجاد</dt>
              <dd className="mt-1 text-text-primary">
                {formatPersianDate(company.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-text-secondary">آخرین به‌روزرسانی</dt>
              <dd className="mt-1 text-text-primary">
                {formatPersianDate(company.updatedAt)}
              </dd>
            </div>
          </dl>
        </article>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-text-primary">کاربران مرتبط</h2>
            <p className="mt-1 text-xs text-text-secondary">
              فهرست کاربران اختصاص‌یافته به این شرکت
            </p>
          </div>
          <DebouncedSearchField
            id="company-detail-users-search"
            value={searchDraft}
            onChange={setSearchDraft}
            placeholder="نام، نام کاربری یا ایمیل"
            aria-label="جست‌وجوی کاربران شرکت"
            maxLength={100}
            wrapperClassName="w-full sm:max-w-sm"
          />
        </div>
        {usersQuery.isLoading ? (
          <p className="py-8 text-center text-sm text-text-secondary" role="status">
            در حال دریافت کاربران...
          </p>
        ) : usersQuery.isError ? (
          <p className="text-sm text-danger" role="alert">
            {getApiErrorMessage(usersQuery.error, "دریافت کاربران انجام نشد.")}
          </p>
        ) : companyUsers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-text-secondary">
            کاربری برای این شرکت ثبت نشده است.
          </p>
        ) : (
          <div className="data-table-viewport rounded-xl border border-border">
            <table className={`min-w-[700px] ${dataTableClassName}`}>
              <thead className="bg-background text-text-secondary">
                <tr>
                  <th scope="col" className={dataTableHeadCellClassName}>نام</th>
                  <th scope="col" className={dataTableHeadCellClassName}>حساب کاربری</th>
                  <th scope="col" className={dataTableHeadCellClassName}>نقش</th>
                  <th scope="col" className={dataTableHeadCellClassName}>وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {companyUsers.map((row) => (
                  <tr key={row.employeeId}>
                    <td className={dataTableBodyCellClassName}>
                      {row.person.firstName} {row.person.lastName}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {row.user ? (
                        <>
                          <span className="block"><bdi>{row.user.username}</bdi></span>
                          <span className="block text-xs text-text-secondary">
                            <bdi>{row.user.email}</bdi>
                          </span>
                        </>
                      ) : "حساب کاربری ندارد"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {row.roleCode === "COMPANY_ADMIN" ? "ادمین شرکت" : "کاربر عادی"}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {row.user?.isActive ? "فعال" : "غیرفعال"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PageControls
          pagination={usersQuery.data?.pagination}
          onPageChange={setUsersPage}
        />
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <h2 className="font-bold text-text-primary">تاریخچه عملیات مدیریتی</h2>
        {auditQuery.isLoading ? (
          <p className="py-8 text-center text-sm text-text-secondary" role="status">
            در حال دریافت تاریخچه...
          </p>
        ) : auditQuery.isError ? (
          <p className="mt-3 text-sm text-danger" role="alert">
            {getApiErrorMessage(
              auditQuery.error,
              "دریافت تاریخچه عملیات انجام نشد.",
            )}
          </p>
        ) : companyAuditLogs.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border py-8 text-center text-sm text-text-secondary">
            عملیات مدیریتی‌ای برای نمایش وجود ندارد.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {companyAuditLogs.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-text-primary">
                    {actionLabels[entry.action] ?? "عملیات مدیریتی"}
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    عامل: {entry.user?.username ?? "نامشخص"}
                  </p>
                </div>
                <time
                  dateTime={entry.createdAt}
                  className="text-xs text-text-secondary"
                >
                  {formatPersianDate(entry.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        )}
        <PageControls
          pagination={auditQuery.data?.pagination}
          onPageChange={setAuditPage}
        />
      </section>
    </section>
  );
}
