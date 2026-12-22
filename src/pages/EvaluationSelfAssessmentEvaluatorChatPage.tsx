import { useQuery } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Link, useParams } from "react-router";
import { useAuth } from "../auth/auth-context";
import { SubmittedSelfAssessmentArtifact } from "../components/evaluation/SubmittedSelfAssessmentArtifact";
import { EvaluationAssignmentRoleBanner } from "../components/evaluation/EvaluationAssignmentRoleBanner";
import {
  getEvaluationAssignment,
  getEvaluationSelfAssessment,
} from "../evaluation/api";
import { getEvaluationErrorMessage } from "../evaluation/evaluationErrorCopy";

export function EvaluationSelfAssessmentEvaluatorChatPage() {
  const { assignmentId = "" } = useParams();
  const { user } = useAuth();
  const companyId = user?.employee?.companyId ?? "";
  const employeeId = user?.employee?.id ?? "";

  const assignmentQuery = useQuery({
    queryKey: ["evaluation", companyId, "assignments", assignmentId],
    enabled: Boolean(companyId && assignmentId),
    queryFn: () => getEvaluationAssignment(companyId, assignmentId),
  });

  const assessmentQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "assignments",
      assignmentId,
      "self-assessment",
    ],
    enabled: Boolean(companyId && assignmentId),
    queryFn: () => getEvaluationSelfAssessment(companyId, assignmentId),
    retry: false,
  });

  const assignment = assignmentQuery.data;
  const assessment = assessmentQuery.data;
  const isEvaluator = Boolean(
    employeeId && assignment?.evaluatorEmployeeId === employeeId,
  );

  if (assignmentQuery.isLoading || assessmentQuery.isLoading) {
    return (
      <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        در حال بارگذاری…
      </div>
    );
  }

  if (!isEvaluator) {
    return (
      <p className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
        فقط ارزیاب این تخصیص می‌تواند فرم ارسال‌شده را در این نما مشاهده کند.
      </p>
    );
  }

  if (assessmentQuery.error) {
    return (
      <p className="rounded-xl border border-border bg-surface p-4 text-sm text-text-secondary">
        {getEvaluationErrorMessage(
          assessmentQuery.error,
          "خودارزیابی برای نمایش در دسترس نیست.",
        )}
      </p>
    );
  }

  const submitted =
    assessment?.displayStatus === "SUBMITTED" ||
    assessment?.displayStatus === "ANALYZED";
  const questions = assessment?.formSchema?.questions ?? [];
  const responses = assessment?.responses ?? {};

  return (
    <div
      className="ai-studio flex min-h-0 flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-background text-foreground"
      dir="rtl"
    >
      <PageHeader assignmentId={assignmentId} />
      {assignment ? (
        <EvaluationAssignmentRoleBanner
          isEvaluator
          isEvaluatee={false}
          isCompanyAdmin={false}
          evaluateeName={assignment.evaluatee?.name ?? "—"}
          evaluatorName={assignment.evaluatorEmployee?.name ?? "—"}
          cycleId={assignment.cycleId}
        />
      ) : null}

      <main className="min-h-0 flex-1 overflow-y-auto px-1 pb-4">
        {!submitted ? (
          <p className="rounded-xl border border-dashed border-border bg-surface p-6 text-center text-sm text-text-secondary">
            {assessment?.displayStatus === "DRAFT"
              ? "ارزیابی‌شونده در حال تکمیل خودارزیابی است. پاسخ‌ها هنوز در دسترس شما نیستند."
              : "خودارزیابی هنوز انجام نشده است."}
          </p>
        ) : (
          <div className="mx-auto max-w-3xl space-y-3">
            <p className="text-xs text-text-secondary">
              محیط گفت‌وگوی ارزیاب — فقط آرتیفکت رسمی خودارزیابی (بدون پیام‌های
              خصوصی AI).
            </p>
            <SubmittedSelfAssessmentArtifact
              title={assessment?.formSchema?.title}
              submittedAt={assessment.submittedAt}
              questions={questions}
              responses={responses}
            />
          </div>
        )}
      </main>
    </div>
  );
}

function PageHeader({ assignmentId }: { assignmentId: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
      <h2 className="text-lg font-bold text-text-primary">
        نمای خودارزیابی (ارزیاب)
      </h2>
      <Link
        to={`/evaluation/assignments/${encodeURIComponent(assignmentId)}?tab=INITIAL`}
        className="inline-flex h-9 items-center gap-1 rounded-xl border border-border px-3 text-xs font-semibold text-text-primary"
      >
        <ArrowRight className="size-4" aria-hidden="true" />
        بازگشت به تخصیص
      </Link>
    </header>
  );
}