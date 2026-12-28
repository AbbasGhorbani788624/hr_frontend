import type { ReactNode } from "react";
import type { StructureStepId } from "./structureStepSearchParams";
import type { StructureStepCompletion } from "../../hooks/useStructureStepCompletion";
import { StructureFlowStepper } from "./StructureFlowStepper";
import { DepartmentsSection } from "../organization/DepartmentsSection";
import { StructureJobsStep } from "./StructureJobsStep";
import { PositionsManagementSection } from "../positions/PositionsManagementSection";
import { StructureEmployeePlacementSection } from "./StructureEmployeePlacementSection";
import { OrgStructureOverviewPanel } from "./OrgStructureOverviewPanel";
import { VersionDraftImportWizard } from "./versions/draft/VersionDraftImportWizard";

export function StructureDesignSteps({
  step,
  onStepChange,
  companyId,
  companyName,
  completion,
  completionLoading,
  draftVersionId,
  onVersionsStep,
  onDraftMutated,
  banner,
}: {
  step: StructureStepId;
  onStepChange: (step: StructureStepId) => void;
  companyId: string;
  companyName: string;
  completion?: StructureStepCompletion;
  completionLoading?: boolean;
  draftVersionId?: string;
  onVersionsStep?: () => void;
  onDraftMutated?: () => Promise<void>;
  banner?: ReactNode;
}) {
  const handleStep = (id: StructureStepId) => {
    if (id === "versions" && onVersionsStep) {
      onVersionsStep();
      return;
    }
    onStepChange(id);
  };

  return (
    <>
      {banner}
      <StructureFlowStepper
        active={step}
        onSelect={handleStep}
        completion={completion}
        completionLoading={completionLoading}
      />
      <div className="mt-6">
        {step === "units" && companyId ? (
          <DepartmentsSection
            companyId={companyId}
            assignManagerPosition={false}
            draftVersionId={draftVersionId}
            onDraftMutated={onDraftMutated}
          />
        ) : null}
        {step === "jobs" && companyId ? (
          <StructureJobsStep companyId={companyId} draftVersionId={draftVersionId} onDraftMutated={onDraftMutated} />
        ) : null}
        {step === "positions" && companyId ? (
          <PositionsManagementSection
            companyId={companyId}
            showLegacyCompetencyTools={false}
            showDepartmentField
            showHierarchyField
            draftVersionId={draftVersionId}
            onDraftMutated={onDraftMutated}
          />
        ) : null}
        {step === "assignments" && companyId ? (
          <div className="space-y-6">
            <StructureEmployeePlacementSection
              companyId={companyId}
              draftVersionId={draftVersionId}
              onDraftMutated={onDraftMutated}
            />
            {draftVersionId && onDraftMutated ? (
              <VersionDraftImportWizard
                companyId={companyId}
                versionId={draftVersionId}
                onImported={onDraftMutated}
              />
            ) : null}
          </div>
        ) : null}
        {step === "overview" && companyId ? (
          <OrgStructureOverviewPanel
            companyId={companyId}
            companyName={companyName}
            draftVersionId={draftVersionId}
          />
        ) : null}
      </div>
    </>
  );
}