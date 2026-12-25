import { useSearchParams } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { useStructureStepCompletion } from "../hooks/useStructureStepCompletion";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { DepartmentsSection } from "../components/organization/DepartmentsSection";
import { PositionsManagementSection } from "../components/positions/PositionsManagementSection";
import {
  StructureFlowStepper,
  type StructureStepId,
} from "../components/structure/StructureFlowStepper";
import { StructureJobsStep } from "../components/structure/StructureJobsStep";
import { OrgStructureOverviewPanel } from "../components/structure/OrgStructureOverviewPanel";
import { OrgStructureVersionsPanel } from "../components/structure/OrgStructureVersionsPanel";
import { StructureEmployeePlacementSection } from "../components/structure/StructureEmployeePlacementSection";
import { searchParamsForStructureStep } from "../components/structure/structureStepSearchParams";

const stepParam = (value: string | null): StructureStepId => {
  if (value === "links") {
    return "assignments";
  }
  if (
    value === "overview" ||
    value === "positions" ||
    value === "jobs" ||
    value === "assignments" ||
    value === "versions"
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
      subtitle="واحدها، پست‌ها و مشاغل — پایهٔ انتظارات و انتساب کارکنان."
    >
      <StructureFlowStepper
        active={step}
        onSelect={setStep}
        completion={completionQuery.data}
        completionLoading={completionQuery.isLoading}
      />

      <div className="mt-6">
        {step === "units" &&
          (companyId ? (
            <DepartmentsSection companyId={companyId} assignManagerPosition={false} />
          ) : (
            <StructureTenantGate />
          ))}
        {step === "jobs" && companyId ? (
          <StructureJobsStep companyId={companyId} />
        ) : null}
        {step === "positions" && (
          <PositionsManagementSection
            companyId={companyId}
            showLegacyCompetencyTools={false}
            showDepartmentField
            showHierarchyField
          />
        )}
        {step === "assignments" &&
          (companyId ? (
            <StructureEmployeePlacementSection companyId={companyId} />
          ) : (
            <StructureTenantGate />
          ))}
        {step === "overview" && companyId ? (
          <OrgStructureOverviewPanel companyId={companyId} companyName={companyName} />
        ) : null}
        {step === "versions" &&
          (companyId ? (
            <OrgStructureVersionsPanel companyId={companyId} companyName={companyName} />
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