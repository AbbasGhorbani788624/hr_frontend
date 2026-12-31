import { JobGradesSetupPanel } from "../jobs/JobGradesSetupPanel";
import { JobsManagementSection } from "../jobs/JobsManagementSection";

export function StructureJobsStep({
  companyId,
  draftVersionId,
  draftFromBlank,
  onDraftMutated,
}: {
  companyId: string;
  draftVersionId?: string;
  draftFromBlank?: boolean;
  onDraftMutated?: () => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      <JobGradesSetupPanel
        draftVersionId={draftVersionId}
        draftFromBlank={draftFromBlank}
        onDraftMutated={onDraftMutated}
      />
      {companyId ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-primary">
            گام ۲ — ثبت و مدیریت مشاغل
          </p>
          <JobsManagementSection
            companyId={companyId}
            showCareerHierarchy
            draftVersionId={draftVersionId}
            onDraftMutated={onDraftMutated}
          />
        </div>
      ) : null}
    </div>
  );
}