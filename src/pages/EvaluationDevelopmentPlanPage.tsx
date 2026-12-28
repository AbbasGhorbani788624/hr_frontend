import { ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router";
import { useAuth } from "../auth/auth-context";
import { DevelopmentPlanWorkspace } from "../components/evaluation/development-plan/DevelopmentPlanWorkspace";
import { useCompany } from "../company/CompanyContext";
import { PageHeader } from "../components/layout/PageHeader";
import { participationCartableBackUrl } from "../components/evaluation/participation/participationViewPersistence";

export function EvaluationDevelopmentPlanPage() {
  const { assignmentId: assignmentIdParam } = useParams<{ assignmentId: string }>();
  const assignmentId = assignmentIdParam?.trim() ?? "";
  const { user } = useAuth();
  const companyCtx = useCompany();
  const companyId =
    user?.employee?.companyId ?? companyCtx.companyId ?? "";

  return (
    <main className="mx-auto max-w-5xl space-y-4 px-3 pb-10 sm:px-4" dir="rtl">
      <Link
        to={`${participationCartableBackUrl("evaluatee")}?tab=development-plans`}
        className="inline-flex items-center gap-1 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold text-primary hover:border-primary/40"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        بازگشت به برنامه‌های توسعه
      </Link>

      <PageHeader
        eyebrow="مدیریت عملکرد"
        title="برنامه توسعه فردی"
        description="از تحلیل عملکرد تا اقدامات توسعه‌ای قابل پیگیری"
        variant="compact"
      />

      {!companyId || !assignmentId ? (
        <p className="text-sm text-danger" role="alert">
          شناسه تخصیص یا شرکت معتبر نیست.
        </p>
      ) : (
        <DevelopmentPlanWorkspace companyId={companyId} assignmentId={assignmentId} />
      )}
    </main>
  );
}