import type { ReactNode } from "react";
import type { StructureStepId } from "./structureStepSearchParams";
import type { StructureStepCompletion } from "../../hooks/useStructureStepCompletion";
import { StructureFlowStepper, type StructureFlowStepperVariant } from "./StructureFlowStepper";
import { DepartmentsSection } from "../organization/DepartmentsSection";
import { StructureJobsStep } from "./StructureJobsStep";
import { PositionsManagementSection } from "../positions/PositionsManagementSection";
import { StructureEmployeePlacementSection } from "./StructureEmployeePlacementSection";
import { OrgStructureOverviewPanel } from "./OrgStructureOverviewPanel";
export function StructureDesignSteps({
  step,
  onStepChange,
  companyId,
  companyName,
  completion,
  completionLoading,
  draftVersionId,
  draftVersionSource,
  onVersionsStep,
  onDraftMutated,
  banner,
  stepperVariant,
  draftExitLink,
  structureWorkspaceContext,
}: {
  step: StructureStepId;
  onStepChange: (step: StructureStepId) => void;
  companyId: string;
  companyName: string;
  completion?: StructureStepCompletion;
  completionLoading?: boolean;
  draftVersionId?: string;
  /** منبع نسخه (مثلاً BLANK برای طراحی از صفر). */
  draftVersionSource?: string;
  onVersionsStep?: () => void;
  onDraftMutated?: () => Promise<void>;
  banner?: ReactNode;
  stepperVariant?: StructureFlowStepperVariant;
  draftExitLink?: { label: string; onClick: () => void };
  structureWorkspaceContext?: "live" | "version-draft";
}) {
  const resolvedVariant: StructureFlowStepperVariant =
    stepperVariant ?? (draftVersionId ? "draft" : "live");

  const handleStep = (id: StructureStepId) => {
    if (id === "versions" && onVersionsStep) {
      onVersionsStep();
      return;
    }
    onStepChange(id);
  };

  const workspace = structureWorkspaceContext ?? (draftVersionId ? "version-draft" : "live");
  const isBlankDraft = draftVersionSource === "BLANK";

  const stepper = (
    <StructureFlowStepper
      active={step}
      onSelect={handleStep}
      completion={completion}
      completionLoading={completionLoading}
      variant={resolvedVariant}
      exitLink={
        draftExitLink ??
        (resolvedVariant === "draft" && onVersionsStep
          ? { label: "بازگشت به فهرست نسخه‌ها", onClick: onVersionsStep }
          : undefined)
      }
    />
  );

  return (
    <>
      {banner}
      {resolvedVariant === "draft" ? (
        <div className="rounded-2xl border border-border bg-surface/40 px-2 pt-2 shadow-sm sm:px-3">
          {stepper}
        </div>
      ) : (
        stepper
      )}
      <div
        id={resolvedVariant === "draft" ? "draft-structure-content" : undefined}
        className={resolvedVariant === "draft" ? "mt-5" : "mt-6"}
      >
        {step === "units" && companyId ? (
          <DepartmentsSection
            companyId={companyId}
            assignManagerPosition={false}
            draftVersionId={draftVersionId}
            draftFromBlank={isBlankDraft}
            onDraftMutated={onDraftMutated}
            structureWorkspaceContext={workspace}
          />
        ) : null}
        {step === "jobs" && companyId ? (
          <StructureJobsStep
            companyId={companyId}
            draftVersionId={draftVersionId}
            draftFromBlank={isBlankDraft}
            onDraftMutated={onDraftMutated}
          />
        ) : null}
        {step === "positions" && companyId ? (
          <PositionsManagementSection
            companyId={companyId}
            showLegacyCompetencyTools={false}
            showDepartmentField
            showHierarchyField
            draftVersionId={draftVersionId}
            onDraftMutated={onDraftMutated}
            structureWorkspaceContext={workspace}
          />
        ) : null}
        {step === "assignments" && companyId ? (
          <StructureEmployeePlacementSection
            companyId={companyId}
            draftVersionId={draftVersionId}
            onDraftMutated={onDraftMutated}
          />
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