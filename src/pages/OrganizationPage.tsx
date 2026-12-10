import { Link } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { DepartmentsSection } from "../components/organization/DepartmentsSection";

export function OrganizationPage() {
  const { companyId } = useCompany();

  return (
    <CompanyAdminPage
      title="واحدهای سازمانی"
      subtitle="اطلاعات ساختاری واحدها را مدیریت کنید؛ اطلاعات عملکرد و شایستگی هر واحد در صفحه مدیریت عملکرد و شایستگی ثبت می‌شود."
      guide="پس از ساخت واحد، اهداف عملکرد و شایستگی‌های مدیر آن را در صفحه مدیریت عملکرد و شایستگی مدیریت کنید."
    >
      <DepartmentsSection companyId={companyId} />
      <p className="text-xs text-text-secondary">
        مرحله بعد:{" "}
        <Link
          to="/expectations"
          className="font-semibold text-primary hover:underline"
        >
          مدیریت عملکرد و شایستگی واحد
        </Link>
      </p>
    </CompanyAdminPage>
  );
}
