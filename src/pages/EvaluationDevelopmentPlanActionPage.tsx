import { ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "../auth/auth-context";
import { useCompany } from "../company/CompanyContext";
import { PageHeader } from "../components/layout/PageHeader";
import { DevelopmentPlanActionProgressControl } from "../components/evaluation/development-plan/DevelopmentPlanActionProgressControl";
import {
  actionStepNumber,
  findActionById,
  prerequisiteStepRef,
} from "../components/evaluation/development-plan/developmentPlanActionUtils";
import {
  developmentPlanActionPath,
  developmentPlanPath,
} from "../components/evaluation/development-plan/developmentPlanRoutes";
import { DevelopmentPlanTimelineBadge } from "../components/evaluation/development-plan/DevelopmentPlanTimelineBadge";
import { DevelopmentPlanLoadingSkeleton } from "../components/evaluation/development-plan/DevelopmentPlanLoadingSkeleton";
import {
  getDevelopmentPlan,
  patchDevelopmentActionProgress,
} from "../evaluation/developmentPlanApi";
import {
  actionStatusLabel,
  actionTimelineStatus,
} from "../evaluation/developmentPlanDisplay";
import { formatPersianDate } from "../evaluation/evaluationParticipationDisplay";
import { getApiErrorMessage } from "../lib/api";
import { invalidateParticipationWorkbench } from "../evaluation/evaluationParticipationQueryKeys";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import { useDocumentTitle } from "../navigation/DocumentTitleProvider";

export function EvaluationDevelopmentPlanActionPage() {
  const { assignmentId: assignmentIdParam, actionId: actionIdParam } =
    useParams<{ assignmentId: string; actionId: string }>();
  const assignmentId = assignmentIdParam?.trim() ?? "";
  const actionId = actionIdParam?.trim() ?? "";
  const { user } = useAuth();
  const companyCtx = useCompany();
  const companyId =
    user?.employee?.companyId ?? companyCtx.companyId ?? "";
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["evaluation", companyId, assignmentId, "development-plan"],
    queryFn: () => getDevelopmentPlan(companyId, assignmentId),
    enabled: Boolean(companyId && assignmentId),
  });

  const resolvedAction =
    query.data && actionId
      ? findActionById(query.data.actions, actionId)
      : undefined;
  useDocumentTitle(resolvedAction?.title);

  const progressMutation = useMutation({
    mutationFn: (progressPercent: number) =>
      patchDevelopmentActionProgress(
        companyId,
        assignmentId,
        actionId,
        progressPercent,
      ),
    onSuccess: () => {
      toast.success("پیشرفت ذخیره شد.");
      void queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, assignmentId, "development-plan"],
      });
      void invalidateParticipationWorkbench(queryClient, companyId);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "ثبت پیشرفت ناموفق بود."));
    },
  });

  if (query.isLoading) {
    return <DevelopmentPlanLoadingSkeleton />;
  }

  if (query.error || !query.data) {
    return (
      <p className="text-sm text-danger" role="alert">
        {getApiErrorMessage(query.error, "دریافت اقدام ناموفق بود.")}
      </p>
    );
  }

  const plan = query.data;
  const action = findActionById(plan.actions, actionId);
  if (!action) {
    return (
      <p className="text-sm text-danger" role="alert">
        اقدام یافت نشد.
      </p>
    );
  }

  const step = actionStepNumber(action, plan.actions);
  const prereq = prerequisiteStepRef(action, plan.actions);
  const timeline = actionTimelineStatus(action);
  const canTrackProgress =
    plan.status === "LOCKED" && Boolean(plan.canWrite);

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-3 pb-10 sm:px-4" dir="rtl">
      <nav className="flex flex-wrap gap-2 text-sm">
        <Link
          to={developmentPlanPath(assignmentId)}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-2 font-semibold text-primary"
        >
          <ArrowRight className="size-4" aria-hidden />
          برنامه توسعه
        </Link>
        {prereq ? (
          <Link
            to={developmentPlanActionPath(assignmentId, prereq.id)}
            className="rounded-xl border border-border px-3 py-2 text-text-secondary hover:border-primary/30"
          >
            پیش‌نیاز: مرحله {toFarsiNumber(String(prereq.step))}
          </Link>
        ) : null}
      </nav>

      <PageHeader
        eyebrow={`مرحله ${toFarsiNumber(String(step))}`}
        title={action.title}
        description={plan.assignment?.cycleTitle ?? undefined}
        variant="compact"
      />

      <section className="space-y-4 rounded-xl border border-border bg-surface/80 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <DevelopmentPlanTimelineBadge status={timeline} />
          <span className="text-sm text-text-secondary">
            {actionStatusLabel(action)}
          </span>
        </div>

        <div>
          <h2 className="text-sm font-bold text-text-primary">شرح اجرا</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-8 text-text-secondary">
            {action.description}
          </p>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <Module label="شروع برنامه‌ریزی‌شده" value={formatPersianDate(action.startDate)} />
          <Module label="پایان برنامه‌ریزی‌شده" value={formatPersianDate(action.endDate)} />
          <Module
            label="ترتیب اجرا"
            value={toFarsiNumber(String(step))}
          />
          <Module
            label="پیش‌نیاز"
            value={
              prereq
                ? `مرحله ${toFarsiNumber(String(prereq.step))}`
                : "ندارد"
            }
          />
        </dl>

        {prereq ? (
          <p className="text-xs text-text-secondary">
            عنوان پیش‌نیاز: {prereq.title}
          </p>
        ) : null}

        {canTrackProgress ? (
          <DevelopmentPlanActionProgressControl
            progressPercent={action.progressPercent}
            disabled={progressMutation.isPending}
            onCommit={(value) => progressMutation.mutate(value)}
          />
        ) : (
          <p className="text-sm text-text-secondary">
            پیشرفت: {toFarsiNumber(String(action.progressPercent))}٪
          </p>
        )}
      </section>

      <p className="text-xs text-text-secondary">
        مدل فعلی فقط تاریخ برنامه‌ریزی‌شده و درصد پیشرفت را نگه می‌دارد؛ تاریخ
        واقعی اجرا و یادداشت‌ها در این نسخه پیاده‌سازی نشده‌اند.
      </p>
    </main>
  );
}

function Module({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd className="mt-0.5 font-semibold text-text-primary">{value}</dd>
    </div>
  );
}