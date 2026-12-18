import { Select } from "../components/ui/Select";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useAuth } from "../auth/auth-context";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { EmployeeCreateForm } from "../components/employees/EmployeeCreateForm";
import { useCompany } from "../company/CompanyContext";

export function EmployeeCreatePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    () => searchParams.get("companyId") ?? "",
  );

  if (!user) {
    return null;
  }

  const adminCompanies = user.companyRoles.filter(
    (assignment) =>
      assignment.role.code === "COMPANY_ADMIN" && assignment.company,
  );

  if (adminCompanies.length === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-4" dir="rtl">
        <div
          className="rounded-2xl border border-danger/30 bg-surface p-6"
          role="alert"
        >
          <h1 className="text-lg font-bold text-text-primary">
            دسترسی مجاز نیست
          </h1>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            افزودن کاربر فقط برای مدیر شرکت در دسترس است.
          </p>
        </div>
        <Link
          to="/people"
          className="inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
        >
          بازگشت به داشبورد
        </Link>
      </div>
    );
  }

  const selectedCompany =
    adminCompanies.find(({ companyId }) => companyId === selectedCompanyId) ??
    adminCompanies[0];
  const companyName =
    selectedCompany.company?.name ?? selectedCompany.companyId;

  const { setCompanyId } = useCompany();

  return (
    <CompanyAdminPage
      title="افزودن کارمند"
      subtitle={`ثبت پرسنل جدید در ${companyName}`}
      guide="پس از ایجاد، از فهرست کارکنان انتساب پست و واحد را تکمیل کنید."
    >
      {adminCompanies.length > 1 ? (
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <label
            htmlFor="employee-company"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            شرکت (هم‌راستا با فرم)
          </label>
          <Select
            id="employee-company"
            value={selectedCompany.companyId}
            onChange={(event) => {
              const nextCompanyId = event.currentTarget.value;
              setSelectedCompanyId(nextCompanyId);
              setCompanyId(nextCompanyId);
              setSearchParams({ companyId: nextCompanyId }, { replace: true });
            }}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 sm:max-w-md"
          >
            {adminCompanies.map(({ companyId, company }) => (
              <option key={companyId} value={companyId}>
                {company?.name ?? companyId}
              </option>
            ))}
          </Select>
        </div>
      ) : null}
      <EmployeeCreateForm
        key={selectedCompany.companyId}
        companyId={selectedCompany.companyId}
        companyName={companyName}
      />
    </CompanyAdminPage>
  );
}
