import { useEffect } from "react";
import { useSearchParams } from "react-router";
import { ArrowRight } from "lucide-react";
import { JobGradesSetupPanel } from "../jobs/JobGradesSetupPanel";
import { JobsManagementSection } from "../jobs/JobsManagementSection";
import { JobDetailPanel } from "../jobs/JobDetailPanel";
import { Button } from "../ui/Button";

export function StructureJobsStep({ companyId }: { companyId: string }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const jobId = searchParams.get("jobId") ?? "";
  const editJobId = searchParams.get("editJobId") ?? "";

  useEffect(() => {
    if (searchParams.get("jobsView") === "career-paths") {
      const next = new URLSearchParams(searchParams);
      next.set("step", "jobs");
      next.delete("jobsView");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const clearJobDetail = () => {
    const next = new URLSearchParams(searchParams);
    next.set("step", "jobs");
    next.delete("jobId");
    setSearchParams(next, { replace: true });
  };

  const openJobDetail = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("step", "jobs");
    next.set("jobId", id);
    next.delete("editJobId");
    setSearchParams(next, { replace: true });
  };

  const openJobEdit = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("step", "jobs");
    next.delete("jobId");
    next.set("editJobId", id);
    setSearchParams(next, { replace: true });
  };

  if (jobId && companyId) {
    return (
      <div className="space-y-4">
        <Button
          type="button"
          onClick={clearJobDetail}
          className="flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-text-secondary hover:bg-background"
        >
          <ArrowRight className="size-4" />
          بازگشت به مشاغل
        </Button>
        <JobDetailPanel
          companyId={companyId}
          jobId={jobId}
          onRequestEdit={openJobEdit}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <JobGradesSetupPanel />
      {companyId ? (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-primary">گام ۲ — ثبت و مدیریت مشاغل</p>
          <JobsManagementSection
            companyId={companyId}
            showCareerHierarchy
            initialEditJobId={editJobId || undefined}
            onOpenJobDetail={openJobDetail}
          />
        </div>
      ) : null}
    </div>
  );
}