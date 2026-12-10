import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { PerformanceCompetencyHub } from "../components/performance-competency/PerformanceCompetencyHub";

export function ExpectationsPage() {
  const { companyId, companyName } = useCompany();

  return (
    <CompanyAdminPage title="مدیریت عملکرد و شایستگی" subtitle="">
      <PerformanceCompetencyHub
        companyId={companyId}
        companyName={companyName}
      />
    </CompanyAdminPage>
  );
}
