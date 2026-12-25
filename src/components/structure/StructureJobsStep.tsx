import { JobGradesSetupPanel } from "../jobs/JobGradesSetupPanel";
import { JobsManagementSection } from "../jobs/JobsManagementSection";

export function StructureJobsStep({ companyId }: { companyId: string }) {
  return (
    <div className="space-y-4">
      <JobGradesSetupPanel />
      {companyId ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-primary">
            گام ۲ — ثبت و مدیریت مشاغل
          </p>
          <JobsManagementSection companyId={companyId} showCareerHierarchy />
        </div>
      ) : null}
    </div>
  );
}