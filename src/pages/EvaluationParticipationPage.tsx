import { AlertCircle, LoaderCircle } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hasEmployeeProfile } from "../auth/authEmployee";
import { useAuth } from "../auth/auth-context";
import { useCompany } from "../company/CompanyContext";
import { ParticipationAdminApprovalsPanel } from "../components/evaluation/participation/ParticipationAdminApprovalsPanel";
import { EvaluationParticipationCyclesTable } from "../components/evaluation/participation/EvaluationParticipationCyclesTable";
import { ParticipationIaHelp } from "../components/evaluation/participation/ParticipationIaHelp";
import {
  ParticipationLensKpiStrip,
  type ParticipationKpiTarget,
} from "../components/evaluation/participation/ParticipationLensKpiStrip";
import { ParticipationPageTabNav } from "../components/evaluation/participation/ParticipationPageTabNav";
import { ParticipationEvaluateeAnalysisEntryCards } from "../components/evaluation/participation/ParticipationEvaluateeAnalysisEntryCards";
import { DevelopmentPlanListTable } from "../components/evaluation/development-plan/DevelopmentPlanListTable";
import { listDevelopmentPlanSummaries } from "../evaluation/developmentPlanApi";
import { useQuery } from "@tanstack/react-query";
import { ParticipationEvaluateeFinalAnalysisPanel } from "../components/evaluation/participation/ParticipationEvaluateeFinalAnalysisPanel";
import { ParticipationEvaluateeSelfAssessmentsPanel } from "../components/evaluation/participation/ParticipationEvaluateeSelfAssessmentsPanel";
import {
  filterEvaluateeFinalAnalysisHub,
  filterEvaluateeSelfAssessmentHub,
} from "../components/evaluation/participation/participateEvaluateeAnalysisHub";
import { ParticipationRoleCartablePanel } from "../components/evaluation/participation/ParticipationRoleCartablePanel";
import { ParticipationRoleViewSwitch } from "../components/evaluation/participation/ParticipationRoleViewSwitch";
import {
  applyParticipationPageSearchParams,
  participationPageBucketFromSearchParam,
  participationPageTabFromSearchParam,
  participationViewFromSearchParam,
  participationWorkbenchLensFromSearchParam,
  persistParticipationView,
  readPersistedParticipationView,
  type ParticipationCartableView,
  type ParticipationPageTab,
} from "../components/evaluation/participation/participationViewPersistence";
import { PageHeader } from "../components/layout/PageHeader";
import { getEvaluationErrorMessage } from "../evaluation/evaluationErrorCopy";
import {
  filterParticipationCycleGroupsForLens,
  groupParticipationAssignmentsByCycle,
  participationOverviewStatusMessage,
  summarizeParticipationForLens,
  type ParticipationKartableBucketFilter,
} from "../evaluation/evaluationParticipationDisplay";
import { useEvaluationParticipationWorkbench } from "../evaluation/hooks/useEvaluationParticipationWorkbench";

const viewLensLabel: Record<Exclude<ParticipationCartableView, "admin">, string> =
  {
    evaluatee: "ارزیابی‌شونده",
    evaluator: "ارزیاب",
  };

export function EvaluationParticipationPage() {
  const { user, hasAnyRole } = useAuth();
  const hasEmployee = hasEmployeeProfile(user);
  const isCompanyAdmin = hasAnyRole(["COMPANY_ADMIN"]);
  const companyCtx = useCompany();
  const companyId =
    user?.employee?.companyId ?? companyCtx.companyId ?? "";

  const [searchParams, setSearchParams] = useSearchParams();
  const contentRef = useRef<HTMLDivElement>(null);

  const [view, setViewState] = useState<ParticipationCartableView>(() => {
    const fromUrl = participationViewFromSearchParam(searchParams.get("view"));
    if (fromUrl && !(fromUrl === "admin" && !isCompanyAdmin)) {
      return fromUrl;
    }
    const stored = readPersistedParticipationView();
    if (stored === "admin" && !isCompanyAdmin) {
      return "evaluatee";
    }
    return stored;
  });

  const [pageTab, setPageTab] = useState<ParticipationPageTab>(() =>
    participationPageTabFromSearchParam(searchParams.get("tab")),
  );
  const [bucketFilter, setBucketFilter] = useState<ParticipationKartableBucketFilter>(
    () => participationPageBucketFromSearchParam(searchParams.get("bucket")),
  );
  const [searchQuery, setSearchQuery] = useState("");

  const syncPageParams = useCallback(
    (
      next: Partial<{
        view: ParticipationCartableView;
        pageTab: ParticipationPageTab;
        bucket: ParticipationKartableBucketFilter;
      }>,
    ) => {
      const params = new URLSearchParams(searchParams);
      applyParticipationPageSearchParams(params, {
        view: next.view ?? view,
        pageTab: next.pageTab ?? pageTab,
        bucket: next.bucket ?? bucketFilter,
      });
      setSearchParams(params, { replace: true });
    },
    [bucketFilter, pageTab, searchParams, setSearchParams, view],
  );

  const scrollToContent = useCallback(() => {
    contentRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const setView = useCallback(
    (next: ParticipationCartableView) => {
      if (next === "admin" && !isCompanyAdmin) {
        return;
      }
      setViewState(next);
      persistParticipationView(next);
      setSearchQuery("");
      setBucketFilter("ALL");
      setPageTab("work");
      syncPageParams({
        view: next,
        pageTab: "work",
        bucket: "ALL",
      });
    },
    [isCompanyAdmin, syncPageParams],
  );

  const setPageTabAndUrl = useCallback(
    (tab: ParticipationPageTab) => {
      setPageTab(tab);
      syncPageParams({ pageTab: tab });
    },
    [syncPageParams],
  );

  const setBucketAndUrl = useCallback(
    (bucket: ParticipationKartableBucketFilter) => {
      setBucketFilter(bucket);
      syncPageParams({ bucket });
    },
    [syncPageParams],
  );

  const roleForView =
    view === "evaluatee" || view === "evaluator" ? view : "evaluatee";
  const showEvaluateeAnalysisTabs = roleForView === "evaluatee";

  useEffect(() => {
  const wantAdminGoalsQueue = searchParams.get("adminGoals") === "1";
  if (wantAdminGoalsQueue && isCompanyAdmin) {
    setViewState("admin");
    persistParticipationView("admin");
    requestAnimationFrame(() => {
      document
        .getElementById("admin-goal-approvals")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
    const viewParam = searchParams.get("view");
    const fromUrl = participationViewFromSearchParam(viewParam);
    if (fromUrl && (fromUrl !== "admin" || isCompanyAdmin)) {
      setViewState(fromUrl);
      persistParticipationView(fromUrl);
    } else if (!viewParam && !wantAdminGoalsQueue) {
      setViewState((current) =>
        current === "admin" ? current : "evaluatee",
      );
    }
    const effectiveLens = participationWorkbenchLensFromSearchParam(viewParam);
    let tab = participationPageTabFromSearchParam(searchParams.get("tab"));
    if (
      effectiveLens !== "evaluatee" &&
      (tab === "self-assessments" ||
        tab === "final-analysis" ||
        tab === "development-plans")
    ) {
      tab = "work";
    }
    setPageTab(tab);
    setBucketFilter(
      participationPageBucketFromSearchParam(searchParams.get("bucket")),
    );
  }, [searchParams, isCompanyAdmin]);

  const { workbenchQuery } = useEvaluationParticipationWorkbench();
  const workbench = workbenchQuery.data;
  const assignments = workbench?.assignments ?? [];

  const developmentPlansQuery = useQuery({
    queryKey: ["evaluation", companyId, "development-plan-summaries"],
    queryFn: () => listDevelopmentPlanSummaries(companyId),
    enabled: Boolean(companyId) && showEvaluateeAnalysisTabs,
  });
  const developmentPlanCount = developmentPlansQuery.data?.length ?? 0;

  const lensSummary = useMemo(
    () => summarizeParticipationForLens(assignments, roleForView),
    [assignments, roleForView],
  );

  const statusCopy = useMemo(
    () => participationOverviewStatusMessage(lensSummary),
    [lensSummary],
  );

  const cycleGroups = useMemo(() => {
    const all = groupParticipationAssignmentsByCycle(assignments);
    return filterParticipationCycleGroupsForLens(all, roleForView);
  }, [assignments, roleForView]);

  const prevRoleRef = useRef(roleForView);
  useEffect(() => {
    if (prevRoleRef.current === roleForView) {
      return;
    }
    prevRoleRef.current = roleForView;
    setSearchQuery("");
    setBucketFilter("ALL");
    setPageTab("work");
    syncPageParams({ pageTab: "work", bucket: "ALL" });
  }, [roleForView, syncPageParams]);

  const showWorkbenchContent = hasEmployee && Boolean(companyId);
  const adminOnlyMode =
    isCompanyAdmin && !hasEmployee && Boolean(companyId) && companyCtx.isReady;

  useEffect(() => {
    if (adminOnlyMode && view !== "admin") {
      setView("admin");
    }
  }, [adminOnlyMode, view, setView]);

  const activeCompanyCycle = workbench?.cycleContext.activeCycle ?? null;

  const evaluateeSelfHubList = useMemo(
    () => filterEvaluateeSelfAssessmentHub(assignments),
    [assignments],
  );
  const evaluateeFinalHubList = useMemo(
    () => filterEvaluateeFinalAnalysisHub(assignments),
    [assignments],
  );
  const showGlobalParticipationEmpty =
    Boolean(workbench) &&
    assignments.length === 0 &&
    !activeCompanyCycle;

  const kpiActiveTarget = useMemo((): ParticipationKpiTarget | null => {
    if (pageTab === "archives") {
      return "archives";
    }
    if (pageTab === "work") {
      if (bucketFilter === "ACTION_REQUIRED") {
        return "action";
      }
      if (bucketFilter === "WAITING") {
        return "waiting";
      }
    }
    return null;
  }, [bucketFilter, pageTab]);

  const handleKpiSelect = useCallback(
    (target: ParticipationKpiTarget) => {
      if (target === "archives") {
        setPageTab("archives");
        setBucketFilter("ALL");
        syncPageParams({ pageTab: "archives", bucket: "ALL" });
      } else {
        setPageTab("work");
        const bucket =
          target === "action" ? "ACTION_REQUIRED" : ("WAITING" as const);
        setBucketFilter(bucket);
        syncPageParams({ pageTab: "work", bucket });
      }
      scrollToContent();
    },
    [scrollToContent, syncPageParams],
  );

  const handlePageTabChange = useCallback(
    (tab: ParticipationPageTab) => {
      setPageTabAndUrl(tab);
      if (tab !== "work") {
        setBucketFilter("ALL");
        syncPageParams({ pageTab: tab, bucket: "ALL" });
      }
      scrollToContent();
    },
    [scrollToContent, setPageTabAndUrl, syncPageParams],
  );

  if (!hasEmployee && !adminOnlyMode) {
    return (
      <main className="mx-auto max-w-3xl space-y-5 pb-8" dir="rtl" role="alert">
        <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold text-primary">مدیریت عملکرد</p>
          <h1 className="mt-1 text-xl font-bold text-text-primary">
            کارتابل مشارکت
          </h1>
        </header>
        <section className="rounded-2xl border border-warning/30 bg-surface p-6">
          <h2 className="font-bold text-text-primary">
            پروندهٔ کارمندی یافت نشد
          </h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            کارتابل ارزیابی برای حساب‌هایی در دسترس است که به‌عنوان کارمند در یک
            شرکت ثبت شده‌اند.
            {isCompanyAdmin
              ? " اگر فقط نقش مدیر شرکت دارید، پس از انتخاب شرکت می‌توانید تب تأییدهای مدیر را ببینید."
              : ""}
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex text-sm font-semibold text-primary hover:underline"
          >
            بازگشت به داشبورد
          </Link>
        </section>
      </main>
    );
  }

  const description = adminOnlyMode
    ? "صف تأیید اهداف دوره‌های فعال شرکت."
    : `نقش فعلی: ${viewLensLabel[roleForView]}`;

  return (
    <main className="mx-auto max-w-6xl space-y-4 pb-10" dir="rtl">
      <PageHeader
        variant="compact"
        eyebrow="مدیریت عملکرد"
        title="کارتابل مشارکت"
        description={description}
        actions={
          <ParticipationRoleViewSwitch
            value={view}
            onChange={setView}
            showAdmin={isCompanyAdmin}
          />
        }
      />

      {view === "admin" && isCompanyAdmin ? (
        companyId ? (
          <ParticipationAdminApprovalsPanel companyId={companyId} />
        ) : (
          <p className="text-sm text-text-secondary" role="alert">
            شرکت فعال انتخاب نشده است.
          </p>
        )
      ) : null}

      {view !== "admin" && showWorkbenchContent ? (
        workbenchQuery.isLoading ? (
          <div
            className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface p-8 text-sm text-text-secondary"
            role="status"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            در حال دریافت وضعیت ارزیابی…
          </div>
        ) : workbenchQuery.error ? (
          <p
            className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
            role="alert"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {getEvaluationErrorMessage(
              workbenchQuery.error,
              "دریافت کارتابل ارزیابی انجام نشد.",
            )}
          </p>
        ) : workbench ? (
          <>
            <ParticipationLensKpiStrip
              summary={lensSummary}
              activeTarget={kpiActiveTarget}
              onSelect={handleKpiSelect}
            />

            {statusCopy.situation !== "ACTION_REQUIRED" ? (
              <p
                className="text-sm leading-6 text-text-secondary"
                role="status"
              >
                {statusCopy.message}
              </p>
            ) : null}

            <ParticipationIaHelp />

            {showGlobalParticipationEmpty ? (
              <EmptyParticipation message="هنوز تخصیص ارزیابی برای شما ثبت نشده است." />
            ) : null}

            <ParticipationPageTabNav
              activeTab={pageTab}
              onTabChange={handlePageTabChange}
              workCount={lensSummary.active}
              archivesCount={lensSummary.archives}
              cyclesCount={cycleGroups.length}
              showEvaluateeAnalysisTabs={showEvaluateeAnalysisTabs}
              selfAssessmentCount={evaluateeSelfHubList.length}
              finalAnalysisCount={evaluateeFinalHubList.length}
              showDevelopmentPlansTab={showEvaluateeAnalysisTabs}
              developmentPlanCount={developmentPlanCount}
            />

            <div ref={contentRef} className="pt-1">
              {pageTab === "work" ? (
                <section
                  role="tabpanel"
                  id="participation-page-panel-work"
                  aria-labelledby="participation-page-tab-work"
                >
                  {companyId && showEvaluateeAnalysisTabs ? (
                    <div className="mb-4">
                      <ParticipationEvaluateeAnalysisEntryCards
                        companyId={companyId}
                        onOpenTab={handlePageTabChange}
                      />
                    </div>
                  ) : null}
                  <ParticipationRoleCartablePanel
                    assignments={assignments}
                    lens={roleForView}
                    companyId={companyId}
                    section="actions"
                    searchQuery={searchQuery}
                    onSearchQueryChange={setSearchQuery}
                    bucketFilter={bucketFilter}
                    onBucketFilterChange={setBucketAndUrl}
                    archivesCount={lensSummary.archives}
                    onGoToArchives={() => handlePageTabChange("archives")}
                  />
                </section>
              ) : null}

              {showEvaluateeAnalysisTabs &&
              pageTab === "self-assessments" &&
              companyId ? (
                <section
                  role="tabpanel"
                  id="participation-page-panel-self-assessments"
                  aria-labelledby="participation-page-tab-self-assessments"
                >
                  <ParticipationEvaluateeSelfAssessmentsPanel
                    assignments={assignments}
                    companyId={companyId}
                  />
                </section>
              ) : null}

              {showEvaluateeAnalysisTabs &&
              pageTab === "development-plans" &&
              companyId ? (
                <section
                  role="tabpanel"
                  id="participation-page-panel-development-plans"
                  aria-labelledby="participation-page-tab-development-plans"
                >
                  <DevelopmentPlanListTable companyId={companyId} />
                </section>
              ) : null}

              {showEvaluateeAnalysisTabs &&
              pageTab === "final-analysis" &&
              companyId ? (
                <section
                  role="tabpanel"
                  id="participation-page-panel-final-analysis"
                  aria-labelledby="participation-page-tab-final-analysis"
                >
                  <ParticipationEvaluateeFinalAnalysisPanel
                    assignments={assignments}
                    companyId={companyId}
                  />
                </section>
              ) : null}

              {pageTab === "archives" ? (
                <section
                  role="tabpanel"
                  id="participation-page-panel-archives"
                  aria-labelledby="participation-page-tab-archives"
                >
                  <ParticipationRoleCartablePanel
                    assignments={assignments}
                    lens={roleForView}
                    companyId={companyId}
                    section="archives"
                    searchQuery={searchQuery}
                    onSearchQueryChange={setSearchQuery}
                    bucketFilter="ALL"
                    onBucketFilterChange={() => {}}
                  />
                </section>
              ) : null}

              {pageTab === "cycles" ? (
                <section
                  role="tabpanel"
                  id="participation-page-panel-cycles"
                  aria-labelledby="participation-page-tab-cycles"
                >
                  {cycleGroups.length > 0 ? (
                    <EvaluationParticipationCyclesTable groups={cycleGroups} />
                  ) : (
                    <p className="text-sm text-text-secondary" role="status">
                      دوره‌ای برای نقش {viewLensLabel[roleForView]} یافت نشد.
                    </p>
                  )}
                </section>
              ) : null}
            </div>
          </>
        ) : null
      ) : null}
    </main>
  );
}

function EmptyParticipation({ message }: { message: string }) {
  return (
    <p
      className="rounded-lg border border-dashed border-border/80 px-3 py-3 text-sm text-text-secondary"
      role="status"
    >
      {message}
    </p>
  );
}