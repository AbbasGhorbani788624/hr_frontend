import { useSearchParams } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { DepartmentsSection } from "../components/organization/DepartmentsSection";
import { PositionsManagementSection } from "../components/positions/PositionsManagementSection";
import { PositionJobRequirementsSection } from "../components/workforce/PositionJobRequirementsSection";
import {
  StructureFlowStepper,
  type StructureStepId,
} from "../components/structure/StructureFlowStepper";
import { StructureJobsStep } from "../components/structure/StructureJobsStep";
import { PositionHierarchyPanel } from "../components/structure/PositionHierarchyPanel";
import { OrgStructureOverviewPanel } from "../components/structure/OrgStructureOverviewPanel";

const stepParam = (value: string | null): StructureStepId => {
  if (
    value === "overview" ||
    value === "positions" ||
    value === "jobs" ||
    value === "links"
  ) {
    return value;
  }
  return "units";
};

export function StructurePage() {
  const { companyId, companyName } = useCompany();
  const [searchParams, setSearchParams] = useSearchParams();
  const step = stepParam(searchParams.get("step"));

  const setStep = (id: StructureStepId) => {
    const next = new URLSearchParams();
    next.set("step", id);
    setSearchParams(next);
  };

  return (
    <CompanyAdminPage
      title="ساختار سازمانی"
      subtitle="واحدها، پست‌ها، مشاغل و ارتباط آن‌ها — پایهٔ انتظارات و انتساب کارکنان."
    >
      <StructureFlowStepper active={step} onSelect={setStep} />

      <div className="mt-6">
        {step === "overview" && companyId ? (
          <OrgStructureOverviewPanel companyId={companyId} companyName={companyName} />
        ) : null}
        {step === "units" && <DepartmentsSection companyId={companyId} />}
        {step === "positions" && (
          <div className="space-y-4">
            {companyId ? <PositionHierarchyPanel companyId={companyId} /> : null}
            <PositionsManagementSection
              companyId={companyId}
              showLegacyCompetencyTools={false}
              showDepartmentField
              showHierarchyField
            />
          </div>
        )}
        {step === "jobs" && companyId ? (
          <StructureJobsStep companyId={companyId} />
        ) : null}
        {step === "links" && <PositionJobRequirementsSection companyId={companyId} />}
      </div>
    </CompanyAdminPage>
  );
}