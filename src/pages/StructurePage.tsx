import { useSearchParams } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { useStructureStepCompletion } from "../hooks/useStructureStepCompletion";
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
import { searchParamsForStructureStep } from "../components/structure/structureStepSearchParams";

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
  const completionQuery = useStructureStepCompletion(companyId);

  const setStep = (id: StructureStepId) => {
    setSearchParams(searchParamsForStructureStep(searchParams, id));
  };

  return (
    <CompanyAdminPage
      title="ساختار سازمانی"
      subtitle="واحدها، پست‌ها، مشاغل و ارتباط آن‌ها — پایهٔ انتظارات و انتساب کارکنان."
    >
      <StructureFlowStepper
        active={step}
        onSelect={setStep}
        completion={completionQuery.data}
        completionLoading={completionQuery.isLoading}
      />

      <div className="mt-6">
        {step === "overview" && companyId ? (
          <OrgStructureOverviewPanel companyId={companyId} companyName={companyName} />
        ) : null}
        {step === "units" &&
          (companyId ? (
            <DepartmentsSection companyId={companyId} />
          ) : (
            <StructureTenantGate />
          ))}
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
        {step === "links" &&
          (companyId ? (
            <PositionJobRequirementsSection companyId={companyId} />
          ) : (
            <StructureTenantGate />
          ))}
      </div>
    </CompanyAdminPage>
  );
}

function StructureTenantGate() {
  return (
    <p
      className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm text-text-secondary"
      role="status"
    >
      برای ویرایش ساختار، ابتدا شرکت جاری را از بالای صفحه انتخاب کنید.
    </p>
  );
}