import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { TenantHomeDashboard } from "../components/tenant-home/TenantHomeDashboard";

export function TenantHomePage() {
  return (
    <CompanyAdminPage title="" subtitle="" hidePageHeader>
      <TenantHomeDashboard />
    </CompanyAdminPage>
  );
}