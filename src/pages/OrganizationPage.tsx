import { Link } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { DepartmentsSection } from "../components/organization/DepartmentsSection";

export function OrganizationPage() {
  const { companyId } = useCompany();

  return (
    <CompanyAdminPage
      title="واحدهای سازمانی"
      subtitle="واحدها محل تعریف «انتظار سازمان» در سطح دپارتمان هستند؛ برای هر کارمند بعداً «واحد کاری» انتخاب می‌شود."
      guide="پس از ساخت واحد، از منوی «انتظارات واحد» نسخهٔ شایستگی فعال بسازید."
    >
      <DepartmentsSection companyId={companyId} />
      <p className="text-xs text-text-secondary">
        مرحله بعد:{" "}
        <Link to="/expectations" className="font-semibold text-primary hover:underline">
          تعریف انتظار برای واحد
        </Link>
      </p>
    </CompanyAdminPage>
  );
}