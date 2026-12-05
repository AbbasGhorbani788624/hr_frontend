import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { PerformanceCompetencyHub } from "../components/performance-competency/PerformanceCompetencyHub";

export function ExpectationsPage() {
  const { companyId, companyName } = useCompany();

  return (
    <CompanyAdminPage
      title="مدیریت انتظارات"
      subtitle="تعریف و مشاهده اهداف عملکردی و شایستگی‌های مورد انتظار برای شرکت، واحد، پست و شغل — بدون جابه‌جایی بین صفحات."
    >
      <PerformanceCompetencyHub companyId={companyId} companyName={companyName} />
    </CompanyAdminPage>
  );
}