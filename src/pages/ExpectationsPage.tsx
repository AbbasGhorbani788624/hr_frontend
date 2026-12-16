import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { PerformanceCompetencyHub } from "../components/performance-competency/PerformanceCompetencyHub";
import { expectationsPageGuide } from "../components/performance-competency/expectationsPageCopy";

export function ExpectationsPage() {
  const { companyId, companyName } = useCompany();

  return (
    <CompanyAdminPage
      title="مدیریت عملکرد و شایستگی"
      subtitle={expectationsPageGuide}
    >
      <PerformanceCompetencyHub
        companyId={companyId}
        companyName={companyName}
      />
    </CompanyAdminPage>
  );
}
