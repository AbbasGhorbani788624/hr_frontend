import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { PerformanceCompetencyHub } from "../components/performance-competency/PerformanceCompetencyHub";
export function ExpectationsPage() {
  const { companyId, companyName } = useCompany();

  return (
    <CompanyAdminPage
      title="انتظارات سازمانی"
      subtitle="تعریف نسخه‌دار اهداف عملکردی و خطوط شایستگی برای هر مالک (شرکت تا کارمند)."
    >
      <PerformanceCompetencyHub
        companyId={companyId}
        companyName={companyName}
      />
    </CompanyAdminPage>
  );
}
