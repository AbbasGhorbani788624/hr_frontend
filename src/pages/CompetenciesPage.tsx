import { Select } from "../components/ui/Select";
import { useState } from "react";
import { useAuth } from "../auth/auth-context";
import { CompetencyCategoriesSection } from "../components/competencies/CompetencyCategoriesSection";
import { CompetencyBankSection } from "../components/competencies/CompetencyBankSection";

export function CompetenciesPage() {
  const { user } = useAuth();
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [categoryRevision, setCategoryRevision] = useState(0);

  if (!user) {
    return null;
  }

  const adminCompanies = [
    ...new Map(
      user.companyRoles
        .filter((assignment) => assignment.role.code === "COMPANY_ADMIN")
        .map((assignment) => [assignment.companyId, assignment]),
    ).values(),
  ];

  if (adminCompanies.length === 0) {
    return (
      <div className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
        <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold text-primary">
            مدیریت منابع شایستگی
          </p>
          <h1 className="mt-1 text-xl font-bold text-text-primary">
            بانک شایستگی شرکت
          </h1>
        </header>
        <div
          className="rounded-2xl border border-danger/30 bg-surface p-6"
          role="alert"
        >
          <h2 className="text-lg font-bold text-text-primary">
            دسترسی مجاز نیست
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            مدیریت بانک شایستگی فقط برای مدیر شرکت در دسترس است.
          </p>
        </div>
      </div>
    );
  }

  const selectedCompany =
    adminCompanies.find(
      (assignment) => assignment.companyId === selectedCompanyId,
    ) ?? adminCompanies[0];

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">مدیریت منابع شایستگی</p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">
          بانک شایستگی شرکت
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          دسته‌بندی‌ها، شایستگی‌ها و سطح‌های موردنیاز شرکت را در یک صفحه
          برای «{selectedCompany.company?.name ?? selectedCompany.companyId}»
          مدیریت کنید.
        </p>
      </header>

      {adminCompanies.length > 1 && (
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <label
            htmlFor="competencies-company"
            className="mb-2 block text-sm font-medium text-text-primary"
          >
            شرکت
          </label>
          <Select
            id="competencies-company"
            value={selectedCompany.companyId}
            onChange={(event) => setSelectedCompanyId(event.currentTarget.value)}
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 sm:max-w-md"
          >
            {adminCompanies.map(({ companyId, company }) => (
              <option key={companyId} value={companyId}>
                {company?.name ?? companyId}
              </option>
            ))}
          </Select>
        </div>
      )}

      {adminCompanies.length > 1 && (
        <div
          className="rounded-2xl border border-warning/30 bg-surface p-6"
          role="alert"
        >
          <h2 className="text-lg font-bold text-text-primary">
            شرکت جاری مشخص نیست
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            API فعلی دسته‌بندی شایستگی شرکت را از نشست کاربر تشخیص می‌دهد و
            برای مدیرانی که به چند شرکت دسترسی دارند پاسخ ۴۰۹ می‌دهد. برای
            استفاده از این بخش، Backend باید امکان تعیین شرکت جاری را فراهم کند.
          </p>
        </div>
      )}

      {adminCompanies.length === 1 && (
        <CompetencyCategoriesSection
          onCategoriesChanged={() =>
            setCategoryRevision((revision) => revision + 1)
          }
        />
      )}

      <CompetencyBankSection
        key={selectedCompany.companyId}
        companyId={selectedCompany.companyId}
        categoryRevision={categoryRevision}
      />
    </div>
  );
}
