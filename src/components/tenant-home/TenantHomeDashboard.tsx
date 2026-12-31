import { useQuery } from "@tanstack/react-query";
import { AlertCircle, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useCompany } from "../../company/CompanyContext";
import { getTenantHomeOverview } from "../../tenant-home/api";
import type { TenantHomeOverview } from "../../tenant-home/types";
import { getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { HomeActionCenter } from "./HomeActionCenter";
import { HomeEvalDevelopmentSection } from "./HomeEvalDevelopmentSection";
import { HomeExecutiveHeader } from "./HomeExecutiveHeader";
import { HomeOnboardingPanel } from "./HomeOnboardingPanel";
import { HomeOrganizationalOverview } from "./HomeOrganizationalOverview";
import { HomePerformanceSection } from "./HomePerformanceSection";
import { StoppedEvaluationsDrawer } from "./StoppedEvaluationsDrawer";
import { TopManagersEvaluationPerformance } from "./TopManagersEvaluationPerformance";
import { HomeNoActiveCycleCallout } from "./HomeNoActiveCycleCallout";

function DashboardContent({
  data,
  companyId,
}: {
  data: TenantHomeOverview;
  companyId: string;
}) {
  const [stoppedDrawerOpen, setStoppedDrawerOpen] = useState(false);
  const workflowZeros =
    data.actions.incompleteOrgPlacements === 0 &&
    data.actions.pendingGoalApprovals === 0 &&
    data.actions.structureVersionsInWorkflow === 0 &&
    data.actions.notificationsActionRequired === 0;

  const isOnboarding = data.dashboardMode === "onboarding";
  const showGlobalNoCycleCallout = data.performanceCycle === null;

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8">
      <HomeActionCenter actions={data.actions} allWorkflowZeros={workflowZeros} />

      {showGlobalNoCycleCallout ? <HomeNoActiveCycleCallout /> : null}

      {isOnboarding ? <HomeOnboardingPanel items={data.onboardingFocus} /> : null}

      <HomePerformanceSection
        performanceCycle={data.performanceCycle}
        stoppedEvaluations={data.stoppedEvaluations}
        onOpenStoppedEvaluations={() => setStoppedDrawerOpen(true)}
        showGlobalNoCycleCallout={showGlobalNoCycleCallout}
      />

      <HomeOrganizationalOverview
        orgHealth={data.orgHealth}
        indicators={data.managementIndicators}
      />

      <TopManagersEvaluationPerformance
        managers={data.topManagersByEvaluationCompletion}
        hasActiveCycle={Boolean(data.stoppedEvaluations.cycleId)}
        showGlobalNoCycleCallout={showGlobalNoCycleCallout}
      />

      <HomeEvalDevelopmentSection totals={data.evaluationTotals} />

      <StoppedEvaluationsDrawer
        companyId={companyId}
        isOpen={stoppedDrawerOpen}
        onClose={() => setStoppedDrawerOpen(false)}
        summary={data.stoppedEvaluations}
      />
    </div>
  );
}

export function TenantHomeDashboard() {
  const { companyId, isReady } = useCompany();

  const overviewQuery = useQuery({
    queryKey: ["tenant-home", companyId, "overview"],
    enabled: Boolean(companyId) && isReady,
    queryFn: () => getTenantHomeOverview(companyId!),
    staleTime: 45_000,
  });

  if (!isReady || !companyId) {
    return <HomeLoadingSkeleton />;
  }

  if (overviewQuery.isLoading) {
    return <HomeLoadingSkeleton />;
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-danger/30 bg-danger-subtle/30 p-6 text-center">
        <AlertCircle className="mx-auto size-8 text-danger" aria-hidden />
        <p className="mt-3 text-sm text-danger">
          {getApiErrorMessage(overviewQuery.error, "بارگذاری داشبورد خانه انجام نشد.")}
        </p>
        <Button
          type="button"
          className="mt-4"
          onClick={() => void overviewQuery.refetch()}
        >
          تلاش مجدد
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <HomeExecutiveHeader welcome={overviewQuery.data.welcome} />
      <DashboardContent data={overviewQuery.data} companyId={companyId} />
    </div>
  );
}

function HomeLoadingSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-4" aria-busy="true">
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden />
        در حال بارگذاری داشبورد…
      </div>
      <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl ring-1 ring-border bg-surface"
          />
        ))}
      </div>
      <div className="h-24 animate-pulse rounded-2xl ring-1 ring-border bg-surface" />
      <div className="h-40 animate-pulse rounded-2xl ring-1 ring-border bg-surface" />
    </div>
  );
}