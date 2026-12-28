import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { useStructureStepCompletion } from "../hooks/useStructureStepCompletion";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import {
  StructureFlowStepper,
  type StructureStepId,
} from "../components/structure/StructureFlowStepper";
import { StructureDesignSteps } from "../components/structure/StructureDesignSteps";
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
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const step = stepParam(searchParams.get("step"));
  const completionQuery = useStructureStepCompletion(companyId);

  useEffect(() => {
    if (step === "versions") {
      navigate("/org-structure/versions", { replace: true });
    }
  }, [navigate, step]);

  const setStep = (id: StructureStepId) => {
    if (id === "versions") {
      navigate("/org-structure/versions");
      return;
    }
    setSearchParams(searchParamsForStructureStep(searchParams, id));
  };

  return (
    <CompanyAdminPage title="" subtitle="" hidePageHeader>
      {companyId ? (
        <StructureDesignSteps
          step={step}
          onStepChange={setStep}
          companyId={companyId}
          companyName={companyName}
          completion={completionQuery.data}
          completionLoading={completionQuery.isLoading}
          onVersionsStep={() => navigate("/org-structure/versions")}
        />
      ) : (
        <>
          <StructureFlowStepper
            active={step}
            onSelect={setStep}
            completion={completionQuery.data}
            completionLoading={completionQuery.isLoading}
          />
          <div className="mt-6">
            <StructureTenantGate />
          </div>
        </>
      )}
      {step === "versions" && companyId ? (
        <div className="mt-6 flex items-center gap-2 p-4 text-sm text-text-secondary">
          در حال انتقال به صفحه نسخه‌ها…
        </div>
      ) : null}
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